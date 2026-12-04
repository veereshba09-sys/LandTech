
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const PROJECT_ID = "landtech-511115";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function respond(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function base64UrlEncode(data: Uint8Array): string {
  let binary = "";

  for (const byte of data) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function encodeJson(data: unknown): string {
  return base64UrlEncode(
    new TextEncoder().encode(JSON.stringify(data)),
  );
}

// Authenticate using the Google service account.
async function getAccessToken(
  credentials: Record<string, unknown>,
): Promise<string> {
  const email = credentials.client_email;
  const privateKey = credentials.private_key;

  if (
    typeof email !== "string" ||
    typeof privateKey !== "string"
  ) {
    throw new Error(
      "Service-account JSON is missing required fields.",
    );
  }

  const now = Math.floor(Date.now() / 1000);

  const header = encodeJson({
    alg: "RS256",
    typ: "JWT",
  });

  const claim = encodeJson({
    iss: email,
    scope: "https://www.googleapis.com/auth/earthengine",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  });

  const unsignedToken = `${header}.${claim}`;

  const pem = privateKey
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");

  const binaryKey = Uint8Array.from(
    atob(pem),
    (character) => character.charCodeAt(0),
  );

  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    binaryKey,
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256",
    },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(unsignedToken),
  );

  const assertion =
    `${unsignedToken}.${base64UrlEncode(
      new Uint8Array(signature),
    )}`;

  const tokenResponse = await fetch(
    "https://oauth2.googleapis.com/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type:
          "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
    },
  );

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok) {
    throw new Error(
      `Google authentication failed (${tokenResponse.status}): ${
        tokenData.error_description ??
        tokenData.error ??
        "Unknown error"
      }`,
    );
  }

  if (typeof tokenData.access_token !== "string") {
    throw new Error("Google did not return an access token.");
  }

  return tokenData.access_token;
}

// Create an Earth Engine map.
async function createEarthEngineMap(
  accessToken: string,
  expression: Record<string, unknown>,
  bandIds: string[],
  ranges: { min: number; max: number }[],
) {
  const response = await fetch(
    `https://earthengine.googleapis.com/v1/projects/${PROJECT_ID}/maps`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        expression,
        fileFormat: "PNG",
        bandIds,
        visualizationOptions: {
          ranges,
        },
      }),
    },
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    return {
      success: false,
      status: response.status,
      data,
    };
  }

  return {
    success: true,
    status: response.status,
    data,
  };
}

// Create an Earth Engine image comparison expression.
function imageNotEqual(
  imageReference: string,
  classValue: number,
) {
  return {
    functionInvocationValue: {
      functionName: "Image.neq",
      arguments: {
        image1: {
          valueReference: imageReference,
        },
        image2: {
          constantValue: classValue,
        },
      },
    },
  };
}

// Combine two image masks.
function imageAnd(
  firstMask: string,
  secondMask: string,
) {
  return {
    functionInvocationValue: {
      functionName: "Image.and",
      arguments: {
        image1: {
          valueReference: firstMask,
        },
        image2: {
          valueReference: secondMask,
        },
      },
    },
  };
}

// Build the Sentinel-2 cloud-masked image expression.
function buildSentinelExpression(
  startDate: string,
  endDate: string,
  cloudLimit: number,
): Record<string, unknown> {
  const values: Record<string, unknown> = {
    // Load Sentinel-2 Surface Reflectance Harmonized.
    collection: {
      functionInvocationValue: {
        functionName: "ImageCollection.load",
        arguments: {
          id: {
            constantValue: "COPERNICUS/S2_SR_HARMONIZED",
          },
        },
      },
    },

    // Date range.
    dateRange: {
      functionInvocationValue: {
        functionName: "DateRange",
        arguments: {
          start: {
            constantValue: startDate,
          },
          end: {
            constantValue: endDate,
          },
        },
      },
    },

    // Filter images by acquisition date.
    dateFilter: {
      functionInvocationValue: {
        functionName: "Filter.dateRangeContains",
        arguments: {
          leftValue: {
            valueReference: "dateRange",
          },
          rightField: {
            constantValue: "system:time_start",
          },
        },
      },
    },

    dateFilteredCollection: {
      functionInvocationValue: {
        functionName: "Collection.filter",
        arguments: {
          collection: {
            valueReference: "collection",
          },
          filter: {
            valueReference: "dateFilter",
          },
        },
      },
    },

    // Filter scenes by overall cloud percentage.
    cloudFilter: {
      functionInvocationValue: {
        functionName: "Filter.lessThan",
        arguments: {
          leftField: {
            constantValue: "CLOUDY_PIXEL_PERCENTAGE",
          },
          rightValue: {
            constantValue: cloudLimit,
          },
        },
      },
    },

    filteredCollection: {
      functionInvocationValue: {
        functionName: "Collection.filter",
        arguments: {
          collection: {
            valueReference: "dateFilteredCollection",
          },
          filter: {
            valueReference: "cloudFilter",
          },
        },
      },
    },

    // Select the Scene Classification Layer for each image.
    sclBand: {
      functionInvocationValue: {
        functionName: "Image.select",
        arguments: {
          input: {
            argumentReference: "image",
          },
          bandSelectors: {
            constantValue: ["SCL"],
          },
        },
      },
    },
  };

  // SCL classes excluded from the image.
  //
  // 0  = No data
  // 1  = Saturated or defective
  // 3  = Cloud shadow
  // 7  = Unclassified
  // 8  = Medium probability cloud
  // 9  = High probability cloud
  // 10 = Cirrus
  // 11 = Snow or ice

  const excludedClasses = [
    0,
    1,
    3,
    7,
    8,
    9,
    10,
    11,
  ];

  // Generate an individual mask for every excluded class.
  for (const classValue of excludedClasses) {
    values[`notClass${classValue}`] = imageNotEqual(
      "sclBand",
      classValue,
    );
  }

  // Combine all masks into one clear-pixel mask.
  let currentMask = `notClass${excludedClasses[0]}`;

  for (let index = 1; index < excludedClasses.length; index++) {
    const classValue = excludedClasses[index];
    const nextMask = `clearMask${index}`;

    values[nextMask] = imageAnd(
      currentMask,
      `notClass${classValue}`,
    );

    currentMask = nextMask;
  }

  // Apply the final clear-pixel mask to each image.
  values.maskedImage = {
    functionInvocationValue: {
      functionName: "Image.updateMask",
      arguments: {
        image: {
          argumentReference: "image",
        },
        mask: {
          valueReference: currentMask,
        },
      },
    },
  };

  // Keep only the natural-colour RGB bands.
  values.rgbImage = {
    functionInvocationValue: {
      functionName: "Image.select",
      arguments: {
        input: {
          valueReference: "maskedImage",
        },
        bandSelectors: {
          constantValue: ["B4", "B3", "B2"],
        },
      },
    },
  };

  // Apply the cloud-masking function to every image.
  values.maskedCollection = {
    functionInvocationValue: {
      functionName: "Collection.map",
      arguments: {
        collection: {
          valueReference: "filteredCollection",
        },
        baseAlgorithm: {
          functionDefinitionValue: {
            argumentNames: ["image"],
            body: "rgbImage",
          },
        },
      },
    },
  };

  // Generate a median composite from the clear RGB observations.
  values.medianImage = {
    functionInvocationValue: {
      functionName: "ImageCollection.reduce",
      arguments: {
        collection: {
          valueReference: "maskedCollection",
        },
        reducer: {
          functionInvocationValue: {
            functionName: "Reducer.median",
            arguments: {},
          },
        },
      },
    },
  };

  return {
    values,
    result: "medianImage",
  };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  try {
    // 1. Read service-account credentials.
    const secret = Deno.env.get("EE_SERVICE_ACCOUNT_JSON");

    if (!secret) {
      return respond({
        success: false,
        message: "EE_SERVICE_ACCOUNT_JSON is not configured.",
      }, 500);
    }

    let credentials: Record<string, unknown>;

    try {
      credentials = JSON.parse(secret);
    } catch {
      return respond({
        success: false,
        message: "The service-account secret is not valid JSON.",
      }, 500);
    }

    // 2. Authenticate with Google Earth Engine.
    const accessToken = await getAccessToken(credentials);

    // 3. Securely fetch an Earth Engine map tile.
    const requestUrl = new URL(req.url);

    if (
      req.method === "GET" &&
      requestUrl.searchParams.get("action") === "tile"
    ) {
      const mapName =
        requestUrl.searchParams.get("mapName") ?? "";

      const zoom = Number(requestUrl.searchParams.get("z"));
      const x = Number(requestUrl.searchParams.get("x"));
      const y = Number(requestUrl.searchParams.get("y"));

      // Only allow maps belonging to this LandTech project.
      if (
        !/^projects\/landtech-511115\/maps\/[A-Za-z0-9_-]+$/.test(mapName) ||
        !Number.isInteger(zoom) ||
        zoom < 0 ||
        zoom > 22 ||
        !Number.isInteger(x) ||
        !Number.isInteger(y) ||
        x < 0 ||
        y < 0 ||
        x >= 2 ** zoom ||
        y >= 2 ** zoom
      ) {
        return respond({
          success: false,
          message: "Invalid map name or tile coordinates.",
        }, 400);
      }

      const tileUrl =
        `https://earthengine.googleapis.com/v1/${mapName}/tiles/${zoom}/${x}/${y}`;

      const tileResponse = await fetch(tileUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!tileResponse.ok) {
        const errorText = await tileResponse.text();

        console.error(
          "Earth Engine tile error:",
          errorText,
        );

        return respond({
          success: false,
          message: "Could not retrieve the Earth Engine tile.",
          details: errorText.slice(0, 1000),
        }, tileResponse.status);
      }

      return new Response(
        await tileResponse.arrayBuffer(),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type":
              tileResponse.headers.get("Content-Type") ??
              "image/png",
            "Cache-Control": "private, max-age=300",
          },
        },
      );
    }

    // 4. Read request body once.
    let requestBody: Record<string, unknown> = {};

    if (req.method === "POST") {
      try {
        const body: unknown = await req.json();

        if (
          body !== null &&
          typeof body === "object" &&
          !Array.isArray(body)
        ) {
          requestBody = body as Record<string, unknown>;
        }
      } catch {
        return respond({
          success: false,
          message: "Invalid JSON request body.",
        }, 400);
      }
    }

    // ACTION 1: Sentinel-2 cloud-masked satellite map.
    if (requestBody.action === "sentinel-map") {
      const startDate =
        typeof requestBody.startDate === "string"
          ? requestBody.startDate
          : "2025-01-01";

      const endDate =
        typeof requestBody.endDate === "string"
          ? requestBody.endDate
          : "2025-03-01";

      const cloudLimit = Number(
        requestBody.cloudLimit ?? 30,
      );

      const validDate = /^\d{4}-\d{2}-\d{2}$/;

      if (
        !validDate.test(startDate) ||
        !validDate.test(endDate) ||
        startDate >= endDate ||
        !Number.isFinite(cloudLimit) ||
        cloudLimit < 0 ||
        cloudLimit > 100
      ) {
        return respond({
          success: false,
          message:
            "Invalid dates or cloud limit. Use YYYY-MM-DD dates and a cloud limit from 0 to 100.",
        }, 400);
      }

      // Build the cloud-masked Sentinel-2 expression.
      const expression = buildSentinelExpression(
        startDate,
        endDate,
        cloudLimit,
      );

      const result = await createEarthEngineMap(
        accessToken,
        expression,

        // Median reduction adds "_median" to band names.
        [
          "B4_median",
          "B3_median",
          "B2_median",
        ],

        [
          { min: 0, max: 3000 },
          { min: 0, max: 3000 },
          { min: 0, max: 3000 },
        ],
      );

      if (!result.success) {
        console.error(
          "Sentinel-2 map creation failed:",
          result.data,
        );

        return respond({
          success: false,
          mapCreated: false,
          message:
            "Sentinel-2 cloud-masked map creation failed.",
          details: result.data,
        }, result.status);
      }

      return respond({
        success: true,
        mapCreated: true,
        mapName: result.data.name,
        dataset: "COPERNICUS/S2_SR_HARMONIZED",
        startDate,
        endDate,
        cloudLimit,
        cloudMask: "SCL",
        excludedSclClasses: [
          0,
          1,
          3,
          7,
          8,
          9,
          10,
          11,
        ],
        bands: [
          "B4_median",
          "B3_median",
          "B2_median",
        ],
        message:
          "Cloud-masked Sentinel-2 satellite map created successfully.",
      });
    }

    // ACTION 2: Original constant test map.
    if (requestBody.action === "test-map") {
      const expression = {
        values: {
          constantImage: {
            functionInvocationValue: {
              functionName: "Image.constant",
              arguments: {
                value: {
                  constantValue: 1,
                },
              },
            },
          },
        },
        result: "constantImage",
      };

      const result = await createEarthEngineMap(
        accessToken,
        expression,
        [],
        [{ min: 0, max: 1 }],
      );

      if (!result.success) {
        console.error(
          "Test map creation failed:",
          result.data,
        );

        return respond({
          success: false,
          mapCreated: false,
          message:
            "Earth Engine test map creation failed.",
          details: result.data,
        }, result.status);
      }

      return respond({
        success: true,
        mapCreated: true,
        mapName: result.data.name,
        message:
          "Earth Engine test map created successfully.",
      });
    }

    // ACTION 3: Verify Earth Engine connection.
    const apiResponse = await fetch(
      `https://earthengine.googleapis.com/v1/projects/${PROJECT_ID}/algorithms`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();

      return respond({
        success: false,
        authenticated: true,
        message:
          "Google authentication succeeded, but Earth Engine access failed.",
        details: errorText.slice(0, 1200),
      }, apiResponse.status);
    }

    return respond({
      success: true,
      authenticated: true,
      earthEngineConnected: true,
      project: PROJECT_ID,
      message:
        "Google Earth Engine authentication and API access succeeded.",
      nextStep:
        "Earth Engine connection verified. Cloud-masked Sentinel-2 map creation is available through the sentinel-map action.",
    });

  } catch (error) {
    console.error(
      "Earth Engine function error:",
      error,
    );

    return respond({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "An unexpected error occurred.",
    }, 500);
  }
});


export interface LandRecord {
  id: string;
  surveyNumber: string;
  village: string;
  taluk: string;
  district: string;
  state: string;
  ownerName: string;
  area: string;
  landType: string;
  status: "Registered" | "Not Surveyed";
  latitude: number;
  longitude: number;
}

export const mockLands: LandRecord[] = [
  {
    id: "LAND-001",
    surveyNumber: "123/1",
    village: "Demo Village",
    taluk: "Demo Taluk",
    district: "Bengaluru Rural",
    state: "Karnataka",
    ownerName: "Sample Owner",
    area: "2.5 acres",
    landType: "Agricultural",
    status: "Registered",
    latitude: 13.0827,
    longitude: 77.5913,
  },
  {
    id: "LAND-002",
    surveyNumber: "456/2",
    village: "Demo Village",
    taluk: "Demo Taluk",
    district: "Bengaluru Rural",
    state: "Karnataka",
    ownerName: "Example Owner",
    area: "1.8 acres",
    landType: "Agricultural",
    status: "Registered",
    latitude: 13.05,
    longitude: 77.60,
  },

  {
    id: "LAND-003",
    surveyNumber: "789/1",
    village: "Demo Village",
    taluk: "Demo Taluk",
    district: "Bengaluru Rural",
    state: "Karnataka",
    ownerName: "Demo Owner 3",
    area: "2.1 acres",
    landType: "Agricultural",
    status: "Registered",
    latitude: 13.0827,
    longitude: 77.5913,
  },
  {
    id: "LAND-004",
    surveyNumber: "124/2",
    village: "Demo Village",
    taluk: "Demo Taluk",
    district: "Bengaluru Rural",
    state: "Karnataka",
    ownerName: "Demo Owner 4",
    area: "1.4 acres",
    landType: "Agricultural",
    status: "Registered",
    latitude: 13.0827,
    longitude: 77.5913,
  },

];

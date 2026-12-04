
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import LandMap from './components/map/LandMap'
import HistoricalLandComparison from './components/map/HistoricalLandComparison'
import { searchLand } from './services/landService'
import {
  submitSurveyApplication,
  getMySurveyApplications,
} from './services/surveyService'
import AuthGate from './components/auth/AuthGate'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Compass,
  FileCheck2,
  FileText,
  Globe2,
  LayoutDashboard,
  Map,
  MapPinned,
  Menu,
  Moon,
  Search,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sprout,
  Sun,
  Users,
  X,
} from 'lucide-react'

type PageName =
  | 'Dashboard'
  | 'Land Explorer'
  | 'Land Records'
  | 'Survey Applications'
  | 'Historical Imagery'
  | 'Reports'
  | 'Settings'

type ApplicationDetails = {
  applicantName: string
  phone: string
  village: string
  taluk: string
  district: string
  reason: string
}

type SurveyApplicationRecord = {
  id: string
  application_number: string
  applicant_name: string
  phone: string
  survey_number: string
  village: string
  taluk: string
  district: string
  application_type: string
  reason: string
  status: string
  owner_approval_status: string
  created_at: string
}

const initialApplication: ApplicationDetails = {
  applicantName: '',
  phone: '',
  village: '',
  taluk: '',
  district: '',
  reason: 'New survey',
}

const navigation = [
  {
    heading: 'WORKSPACE',
    items: [
      { name: 'Dashboard', icon: LayoutDashboard },
      { name: 'Land Explorer', icon: Map },
      { name: 'Land Records', icon: FileText },
      { name: 'Survey Applications', icon: FileCheck2 },
    ],
  },
  {
    heading: 'GEOSPATIAL INTELLIGENCE',
    items: [
      { name: 'Historical Imagery', icon: Clock3 },
      { name: 'Reports', icon: Activity },
    ],
  },
]

const stats = [
  {
    label: 'Registered parcels',
    value: '12,840',
    change: '+8.2%',
    detail: 'vs. previous month',
    icon: MapPinned,
    tone: 'green',
  },
  {
    label: 'Survey applications',
    value: '284',
    change: '+12.5%',
    detail: 'vs. previous month',
    icon: FileCheck2,
    tone: 'blue',
  },
  {
    label: 'Pending verification',
    value: '46',
    change: '-4.3%',
    detail: 'vs. previous month',
    icon: ShieldCheck,
    tone: 'amber',
  },
  {
    label: 'Areas monitored',
    value: '8,620 ha',
    change: '+5.1%',
    detail: 'vs. previous month',
    icon: Sprout,
    tone: 'purple',
  },
]

const activities = [
  {
    title: 'Resurvey application submitted',
    location: 'Survey No. 124/3 · Tumakuru',
    time: '12 minutes ago',
    status: 'Under review',
    tone: 'amber',
  },
  {
    title: 'Land record updated',
    location: 'Survey No. 86/1 · Kunigal',
    time: '48 minutes ago',
    status: 'Completed',
    tone: 'green',
  },
  {
    title: 'Field verification requested',
    location: 'Survey No. 42/7 · Gubbi',
    time: '2 hours ago',
    status: 'Scheduled',
    tone: 'blue',
  },
  {
    title: 'Boundary discrepancy flagged',
    location: 'Survey No. 19/2 · Tiptur',
    time: '3 hours ago',
    status: 'Needs review',
    tone: 'red',
  },
]

const surveyTypes = [
  {
    value: 'New survey',
    title: 'New Land Survey',
    description: 'Survey land without an available record.',
    icon: MapPinned,
  },
  {
    value: 'Resurvey',
    title: 'Resurvey',
    description: 'Recheck existing land measurements.',
    icon: Compass,
  },
  {
    value: 'Boundary dispute',
    title: 'Boundary Dispute',
    description: 'Request a review of disputed boundaries.',
    icon: ShieldCheck,
  },
  {
    value: 'Correction of land records',
    title: 'Record Correction',
    description: 'Request a review of incorrect land details.',
    icon: FileText,
  },
]

function SurveyApplicationForm({
  application,
  surveyNumber,
  onChange,
  onSubmit,
  onCancel,
  submitting,
}: {
  application: ApplicationDetails
  surveyNumber: string
  onChange: (field: keyof ApplicationDetails, value: string) => void
  onSubmit: () => void
  onCancel: () => void
  submitting: boolean
}) {
  return (
    <section className="survey-application">
      <div className="survey-hero">
        <div className="survey-hero-copy">
          <span className="survey-kicker">
            <MapPinned size={15} />
            LAND SERVICES / APPLICATION
          </span>

          <h2>Apply for a land survey</h2>

          <p>
            Provide your contact and land location details to prepare
            your survey request.
          </p>

          <div className="survey-trust-note">
            <ShieldCheck size={16} />
            Secure, clear and easy-to-follow application process
          </div>
        </div>

        <div className="survey-hero-icon" aria-hidden="true">
          <MapPinned size={42} strokeWidth={1.3} />
          <span>LANDTECH</span>
        </div>
      </div>

      <div className="survey-progress" aria-label="Application progress">
        <div className="survey-progress-step active">
          <span>1</span>
          <div>
            <strong>Applicant details</strong>
            <small>Contact information</small>
          </div>
        </div>

        <div className="survey-progress-line" />

        <div className="survey-progress-step">
          <span>2</span>
          <div>
            <strong>Land details</strong>
            <small>Location and request</small>
          </div>
        </div>

        <div className="survey-progress-line" />

        <div className="survey-progress-step">
          <span>3</span>
          <div>
            <strong>Submit</strong>
            <small>Review your request</small>
          </div>
        </div>
      </div>

      <form
        className="survey-form-card"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <div className="survey-section-heading">
          <span className="survey-section-icon">
            <Users size={19} />
          </span>

          <div>
            <h3>Applicant information</h3>
            <p>Who is requesting the land survey?</p>
          </div>
        </div>

        <div className="survey-fields">
          <label className="survey-field survey-field-full">
            Full name <span>*</span>
            <input
              required
              autoComplete="name"
              value={application.applicantName}
              onChange={(event) =>
                onChange('applicantName', event.target.value)
              }
              placeholder="Enter applicant's full name"
            />
          </label>

          <label className="survey-field">
            Mobile number <span>*</span>
            <input
              required
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              pattern="[0-9]{10}"
              maxLength={10}
              title="Enter a 10-digit mobile number"
              value={application.phone}
              onChange={(event) =>
                onChange(
                  'phone',
                  event.target.value.replace(/\D/g, '').slice(0, 10),
                )
              }
              placeholder="10-digit mobile number"
            />
          </label>

          <label className="survey-field">
            Village <span>*</span>
            <input
              required
              autoComplete="address-level4"
              value={application.village}
              onChange={(event) =>
                onChange('village', event.target.value)
              }
              placeholder="Enter village name"
            />
          </label>

          <label className="survey-field">
            Taluk <span>*</span>
            <input
              required
              value={application.taluk}
              onChange={(event) =>
                onChange('taluk', event.target.value)
              }
              placeholder="Enter taluk"
            />
          </label>

          <label className="survey-field">
            District <span>*</span>
            <input
              required
              value={application.district}
              onChange={(event) =>
                onChange('district', event.target.value)
              }
              placeholder="Enter district"
            />
          </label>

          <label className="survey-field survey-field-full">
            Survey number
            <input
              value={surveyNumber}
              readOnly
              aria-readonly="true"
              placeholder="No survey number entered"
            />
            <small className="survey-field-hint">
              This is the survey number you searched for.
            </small>
          </label>
        </div>

        <div className="survey-divider" />

        <div className="survey-section-heading">
          <span className="survey-section-icon">
            <Map size={19} />
          </span>

          <div>
            <h3>Type of survey request</h3>
            <p>Select the option that best matches your requirement.</p>
          </div>
        </div>

        <div className="survey-type-grid">
          {surveyTypes.map((type) => {
            const Icon = type.icon
            const selected = application.reason === type.value

            return (
              <button
                type="button"
                key={type.value}
                className={`survey-type-card ${selected ? 'selected' : ''}`}
                onClick={() => onChange('reason', type.value)}
                aria-pressed={selected}
              >
                <span className="survey-type-icon">
                  <Icon size={21} />
                </span>

                <span className="survey-type-copy">
                  <strong>{type.title}</strong>
                  <small>{type.description}</small>
                </span>

                <span className="survey-radio">
                  {selected && <span />}
                </span>
              </button>
            )
          })}
        </div>

        <div className="survey-info-banner">
          <FileText size={20} />

          <div>
            <strong>Documents to keep ready</strong>
            <p>
              Keep any available land records or supporting documents
              ready. Requirements may vary depending on the type of request.
            </p>
          </div>
        </div>

        <div className="survey-demo-notice">
          <ShieldCheck size={17} />
          <p>
            Your application will be saved in the LandTech database.
            This demonstration is not connected to a government department.
          </p>
        </div>

        <div className="survey-form-footer">
          <button
            type="button"
            className="survey-cancel-btn"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="survey-submit-btn"
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit application'}
            {!submitting && <ArrowUpRight size={17} />}
          </button>
        </div>
      </form>
    </section>
  )
}

function App() {
  const [activePage, setActivePage] = useState<PageName>('Dashboard')
  const [searchText, setSearchText] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Google account profile
  const [userName, setUserName] = useState('Land Administrator')
  const [userEmail, setUserEmail] = useState('')
  const [userAvatar, setUserAvatar] = useState('')

  // My survey applications
  const [myApplications, setMyApplications] =
    useState<SurveyApplicationRecord[]>([])
  const [applicationsLoading, setApplicationsLoading] = useState(false)
  const [applicationsError, setApplicationsError] = useState('')
  const [applicationsRefresh, setApplicationsRefresh] = useState(0)

  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  const [searchedLand, setSearchedLand] = useState<
    Awaited<ReturnType<typeof searchLand>> | undefined
  >(undefined)

  const [searchMessage, setSearchMessage] = useState('')
  const [showApplicationForm, setShowApplicationForm] = useState(false)
  const [applicationSubmitted, setApplicationSubmitted] = useState(false)
  const [submittingApplication, setSubmittingApplication] = useState(false)
  const [applicationNumber, setApplicationNumber] = useState('')

  const [submittedApplication, setSubmittedApplication] =
    useState<ApplicationDetails | null>(null)

  const [application, setApplication] =
    useState<ApplicationDetails>(initialApplication)

  // Load Google profile
  useEffect(() => {
    let mounted = true

    const updateProfile = (user: {
      email?: string
      user_metadata?: Record<string, unknown>
    } | null) => {
      if (!mounted) return

      if (!user) {
        setUserName('Land Administrator')
        setUserEmail('')
        setUserAvatar('')
        return
      }

      const metadata = user.user_metadata || {}

      const name =
        (typeof metadata.full_name === 'string' && metadata.full_name) ||
        (typeof metadata.name === 'string' && metadata.name) ||
        user.email?.split('@')[0] ||
        'User'

      const avatar =
        (typeof metadata.avatar_url === 'string' && metadata.avatar_url) ||
        (typeof metadata.picture === 'string' && metadata.picture) ||
        ''

      setUserName(name)
      setUserEmail(user.email || '')
      setUserAvatar(avatar)
    }

    const loadProfile = async () => {
      const { data, error } = await supabase.auth.getUser()

      if (!mounted) return

      if (error) {
        console.error('Unable to load Google profile:', error.message)
        return
      }

      updateProfile(data.user)
    }

    void loadProfile()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      updateProfile(session?.user ?? null)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Load applications when the Survey Applications page is opened
  useEffect(() => {
    if (activePage !== 'Survey Applications') return

    let cancelled = false

    const loadApplications = async () => {
      setApplicationsLoading(true)
      setApplicationsError('')

      try {
        const data = await getMySurveyApplications()

        if (!cancelled) {
          setMyApplications(data as SurveyApplicationRecord[])
        }
      } catch (error) {
        console.error('Unable to load applications:', error)

        if (!cancelled) {
          setApplicationsError(
            error instanceof Error
              ? error.message
              : 'Unable to load applications.',
          )
        }
      } finally {
        if (!cancelled) {
          setApplicationsLoading(false)
        }
      }
    }

    void loadApplications()

    return () => {
      cancelled = true
    }
  }, [activePage, applicationsRefresh])

  const selectPage = (name: string) => {
    setActivePage(name as PageName)
    setMobileMenuOpen(false)
  }

  const handleLandSearch = async () => {
    setShowApplicationForm(false)
    setApplicationSubmitted(false)
    setSubmittedApplication(null)
    setApplicationNumber('')

    const query = searchText.trim()
    setActivePage('Land Explorer')
    setMobileMenuOpen(false)

    if (!query) {
      setSearchMessage('Please enter a survey number.')
      setSearchedLand(undefined)
      return
    }

    setSearchedLand(undefined)
    setSearchMessage('Searching land records...')

    try {
      const result = await searchLand(query)

      setSearchedLand(result ?? undefined)

      setSearchMessage(
        result
          ? ''
          : 'This land was not found in the sample records. You can prepare a survey application if needed.',
      )
    } catch (error) {
      console.error('Land search failed:', error)
      setSearchedLand(undefined)
      setSearchMessage('Unable to search land records. Please try again.')
    }
  }

  const handleApplicationChange = (
    field: keyof ApplicationDetails,
    value: string,
  ) => {
    setApplication((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  const startApplication = () => {
    setApplication(initialApplication)
    setShowApplicationForm(true)
    setApplicationSubmitted(false)
    setSubmittedApplication(null)
    setApplicationNumber('')
  }

  const cancelApplication = () => {
    if (submittingApplication) return
    setShowApplicationForm(false)
  }

  // Submit application to Supabase
  const submitApplication = async () => {
    if (submittingApplication) return

    setSubmittingApplication(true)

    try {
      const result = await submitSurveyApplication({
        applicant_name: application.applicantName.trim(),
        phone: application.phone.trim(),
        survey_number: searchText.trim(),
        village: application.village.trim(),
        taluk: application.taluk.trim(),
        district: application.district.trim(),
        application_type:
          application.reason === 'Resurvey' ? 'resurvey' : 'new_survey',
        reason: application.reason,
        parcel_id: searchedLand?.id ?? null,
      })

      setSubmittedApplication({ ...application })
      setApplicationNumber(result.application_number)
      setApplicationSubmitted(true)
      setShowApplicationForm(false)

      // Refresh the user's application list for the next visit
      try {
        const updatedApplications = await getMySurveyApplications()
        setMyApplications(updatedApplications as SurveyApplicationRecord[])
      } catch (refreshError) {
        console.error('Application list refresh failed:', refreshError)
      }
    } catch (error) {
      console.error('Survey application submission failed:', error)

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to submit application. Please try again.'

      window.alert(message)
    } finally {
      setSubmittingApplication(false)
    }
  }

  const toggleTheme = () => {
    setTheme((current) => (current === 'light' ? 'dark' : 'light'))
  }

  const profileInitial = userName.charAt(0).toUpperCase() || 'U'

  const profileImage = (
    <img
      src={userAvatar}
      alt={`${userName}'s Google profile`}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        borderRadius: 'inherit',
        display: 'block',
      }}
    />
  )

  return (
    <div className={`app-shell theme-${theme}`}>
      {mobileMenuOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <Globe2 size={24} strokeWidth={1.8} />
          </div>

          <div>
            <div className="brand-name">LandTech</div>
            <div className="brand-subtitle">LAND INTELLIGENCE</div>
          </div>

          <button
            className="icon-button sidebar-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-icon">
            <MapPinned size={18} />
          </div>

          <div className="workspace-copy">
            <strong>Karnataka Workspace</strong>
            <span>Land administration</span>
          </div>

          <ChevronDown size={16} />
        </div>

        <nav className="sidebar-nav">
          {navigation.map((group) => (
            <div className="nav-group" key={group.heading}>
              <div className="nav-heading">{group.heading}</div>

              {group.items.map(({ name, icon: Icon }) => (
                <button
                  key={name}
                  className={`nav-item ${
                    activePage === name ? 'nav-item-active' : ''
                  }`}
                  onClick={() => selectPage(name)}
                >
                  <Icon size={19} strokeWidth={1.8} />
                  <span>{name}</span>

                  {name === 'Survey Applications' && (
                    <span className="nav-count">
                      {myApplications.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="satellite-card">
            <div className="satellite-card-icon">
              <Compass size={20} />
            </div>

            <strong>Earth intelligence</strong>

            <p>
              Explore land through satellite imagery and geospatial analysis.
            </p>

            <button onClick={() => selectPage('Historical Imagery')}>
              Explore imagery <ArrowUpRight size={15} />
            </button>
          </div>

          <button
            className={`nav-item ${
              activePage === 'Settings' ? 'nav-item-active' : ''
            }`}
            onClick={() => selectPage('Settings')}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="profile">
            <div className="avatar">
              {userAvatar ? profileImage : profileInitial}
            </div>

            <div className="profile-copy">
              <strong>{userName}</strong>
              <span>{userEmail || 'Google account'}</span>
            </div>

            <ChevronDown size={16} />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>

            <div className="breadcrumb">
              <span>LandTech</span>
              <span className="breadcrumb-separator">/</span>
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="global-search">
              <Search size={17} />

              <input
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search survey no., village..."
                aria-label="Search survey number or village"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    void handleLandSearch()
                  }
                }}
              />

              <button
                type="button"
                className="search-submit"
                aria-label="Search land"
                onClick={() => void handleLandSearch()}
              >
                <span>↵</span>
              </button>
            </div>

            <button
              type="button"
              className="icon-button theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
            </button>

            <button
              className="icon-button notification-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
              <span />
            </button>

            <div className="topbar-avatar">
              {userAvatar ? profileImage : profileInitial}
            </div>
          </div>
        </header>

        {activePage === 'Dashboard' ? (
          <div className="page-content">
            <section className="welcome-row">
              <div>
                <div className="eyebrow">
                  <span className="live-dot" /> LAND INTELLIGENCE OVERVIEW
                </div>

                <h1>
                  Good morning, {userName} <span>✳</span>
                </h1>

                <p>
                  Here’s what’s happening across your land management workspace.
                </p>
              </div>

              <div className="welcome-actions">
                <button
                  className="button-secondary"
                  onClick={() => selectPage('Reports')}
                >
                  <FileText size={17} /> View reports
                </button>

                <button
                  className="button-primary"
                  onClick={() => selectPage('Land Explorer')}
                >
                  <MapPinned size={17} /> Explore land
                </button>
              </div>
            </section>

            <section className="stats-grid">
              {stats.map((stat) => {
                const Icon = stat.icon

                return (
                  <article className="stat-card" key={stat.label}>
                    <div className="stat-card-top">
                      <span>{stat.label}</span>

                      <div className={`stat-icon stat-icon-${stat.tone}`}>
                        <Icon size={20} strokeWidth={1.8} />
                      </div>
                    </div>

                    <div className="stat-value">{stat.value}</div>

                    <div className="stat-footer">
                      <span
                        className={`stat-change ${
                          stat.change.startsWith('-') ? 'change-down' : ''
                        }`}
                      >
                        {stat.change.startsWith('-') ? (
                          <ArrowDownRight size={15} />
                        ) : (
                          <ArrowUpRight size={15} />
                        )}
                        {stat.change}
                      </span>

                      <span>{stat.detail}</span>
                    </div>
                  </article>
                )
              })}
            </section>

            <section className="main-grid">
              <article className="panel map-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Land overview</h2>
                    <p>Illustrative view of a monitored region</p>
                  </div>

                  <button
                    className="button-secondary compact-button"
                    onClick={() => selectPage('Land Explorer')}
                  >
                    Open explorer <ArrowUpRight size={15} />
                  </button>
                </div>

                <div className="map-preview">
                  <div className="map-preview-grid" />
                  <div className="map-river" />
                  <div className="map-field map-field-one" />
                  <div className="map-field map-field-two" />
                  <div className="map-field map-field-three" />
                  <div className="map-field map-field-four" />
                  <div className="map-road map-road-one" />
                  <div className="map-road map-road-two" />

                  <div className="map-parcel parcel-one">
                    <span>124/3</span>
                  </div>

                  <div className="map-parcel parcel-two">
                    <span>124/4</span>
                  </div>

                  <div className="map-parcel parcel-three">
                    <span>125/1</span>
                  </div>

                  <div className="map-location">
                    <MapPinned size={17} />
                    <span>Tumakuru district</span>
                  </div>

                  <div className="map-scale">
                    Illustrative preview · Not cadastral data
                  </div>
                </div>

                <div className="map-legend">
                  <span>
                    <i className="legend-boundary" /> Parcel outline
                  </span>

                  <span>
                    <i className="legend-monitored" /> Monitored area
                  </span>

                  <span>
                    <i className="legend-road" /> Road network
                  </span>
                </div>
              </article>

              <article className="panel imagery-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Satellite intelligence</h2>
                    <p>Explore land changes over time</p>
                  </div>

                  <div className="imagery-icon">
                    <Clock3 size={19} />
                  </div>
                </div>

                <div className="imagery-visual">
                  <div className="imagery-sky" />
                  <div className="imagery-terrain terrain-a" />
                  <div className="imagery-terrain terrain-b" />
                  <div className="imagery-terrain terrain-c" />
                  <div className="imagery-terrain terrain-d" />
                  <div className="imagery-terrain terrain-e" />

                  <div className="imagery-overlay-label">
                    <Clock3 size={13} /> TIME SERIES EXPLORER
                  </div>
                </div>

                <div className="imagery-bottom">
                  <div>
                    <span className="small-label">SATELLITE DATA</span>
                    <strong>Historical imagery explorer</strong>
                    <p>Compare available observations across dates.</p>
                  </div>

                  <button
                    className="round-arrow"
                    onClick={() => selectPage('Historical Imagery')}
                    aria-label="Open historical imagery"
                  >
                    <ArrowUpRight size={19} />
                  </button>
                </div>
              </article>
            </section>

            <section className="panel activity-panel">
              <div className="panel-heading activity-heading">
                <div>
                  <h2>Recent activity</h2>
                  <p>Latest updates across your workspace</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => selectPage('Survey Applications')}
                >
                  View applications <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="activity-table">
                <div className="activity-table-head">
                  <span>ACTIVITY</span>
                  <span>TIME</span>
                  <span>STATUS</span>
                </div>

                {activities.map((activity) => (
                  <div className="activity-row" key={activity.title}>
                    <div className="activity-main">
                      <div
                        className={`activity-symbol activity-symbol-${activity.tone}`}
                      >
                        <MapPinned size={17} />
                      </div>

                      <div>
                        <strong>{activity.title}</strong>
                        <span>{activity.location}</span>
                      </div>
                    </div>

                    <span className="activity-time">{activity.time}</span>

                    <span className={`status-pill status-${activity.tone}`}>
                      <i /> {activity.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <footer className="page-footer">
              <span>
                LANDTECH <span className="footer-dot">•</span> DIGITAL LAND
                INTELLIGENCE
              </span>

              <span>
                Satellite imagery availability depends on location and acquisition
                date.
              </span>
            </footer>
          </div>
        ) : (
          <section className={`placeholder-page ${activePage === 'Land Explorer' ? 'land-explorer-page' : ''}`}>
            <div className="placeholder-icon">
              {activePage === 'Land Explorer' ? (
                <Map size={28} />
              ) : activePage === 'Historical Imagery' ? (
                <Clock3 size={28} />
              ) : activePage === 'Land Records' ? (
                <FileText size={28} />
              ) : activePage === 'Survey Applications' ? (
                <FileCheck2 size={28} />
              ) : activePage === 'Reports' ? (
                <Activity size={28} />
              ) : activePage === 'Settings' ? (
                <Settings size={28} />
              ) : (
                <Users size={28} />
              )}
            </div>

            <div className="eyebrow">LANDTECH WORKSPACE</div>

            <h1>{activePage}</h1>

            {activePage === 'Land Explorer' ? (
              <>
                <p>
                  Search a survey number to view its registered record. The
                  displayed details depend on the records available in the
                  database.
                </p>

                <div className="explorer-search">
                  <Search size={18} />

                  <input
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Enter survey number, e.g. 125/2"
                    aria-label="Enter survey number"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        void handleLandSearch()
                      }
                    }}
                  />

                  <button
                    className="button-primary"
                    onClick={() => void handleLandSearch()}
                  >
                    Search land
                  </button>
                </div>

                {searchMessage && (
                  <div className="search-notice" role="status">
                    <Search size={18} />
                    <span>{searchMessage}</span>
                  </div>
                )}

                {!searchedLand &&
                  searchText.trim() !== '' &&
                  searchMessage !== '' &&
                  searchMessage !== 'Searching land records...' &&
                  !searchMessage.includes('Please enter') && (
                    <div className="survey-application-wrapper">
                      {!showApplicationForm && !applicationSubmitted && (
                        <div className="survey-not-found-card">
                          <div className="survey-not-found-icon">
                            <MapPinned size={25} />
                          </div>

                          <div className="survey-not-found-copy">
                            <span className="survey-not-found-label">
                              LAND RECORD NOT FOUND
                            </span>

                            <h2>Need a land survey?</h2>

                            <p>
                              This survey number is not available in the current
                              sample records. You can prepare a survey application.
                              This result does not establish the official survey
                              status of the land.
                            </p>

                            <button
                              type="button"
                              className="button-primary"
                              onClick={startApplication}
                            >
                              <FileCheck2 size={17} />
                              Apply for Survey
                              <ArrowUpRight size={16} />
                            </button>
                          </div>
                        </div>
                      )}

                      {showApplicationForm && !applicationSubmitted && (
                        <SurveyApplicationForm
                          application={application}
                          surveyNumber={searchText.trim()}
                          onChange={handleApplicationChange}
                          onSubmit={() => void submitApplication()}
                          onCancel={cancelApplication}
                          submitting={submittingApplication}
                        />
                      )}

                      {applicationSubmitted && submittedApplication && (
                        <div className="survey-success-card" role="status">
                          <div className="survey-success-icon">
                            <CheckCircle2 size={34} />
                          </div>

                          <span className="survey-success-kicker">
                            APPLICATION SUBMITTED SUCCESSFULLY
                          </span>

                          <h2>Your application has been saved!</h2>

                          <p>
                            Your application is saved in the LandTech database.
                            It is awaiting review and owner approval where applicable.
                            This demonstration is not connected to a government
                            department.
                          </p>

                          <div className="survey-success-summary">
                            <div>
                              <span>Application number</span>
                              <strong>{applicationNumber}</strong>
                            </div>

                            <div>
                              <span>Applicant</span>
                              <strong>
                                {submittedApplication.applicantName}
                              </strong>
                            </div>

                            <div>
                              <span>Survey number</span>
                              <strong>{searchText.trim()}</strong>
                            </div>

                            <div>
                              <span>Village</span>
                              <strong>{submittedApplication.village}</strong>
                            </div>

                            <div>
                              <span>Request type</span>
                              <strong>{submittedApplication.reason}</strong>
                            </div>
                          </div>

                          <div className="survey-success-actions">
                            <button
                              type="button"
                              className="button-primary"
                              onClick={() => {
                                setApplication(initialApplication)
                                setApplicationSubmitted(false)
                                setSubmittedApplication(null)
                                setApplicationNumber('')
                                setShowApplicationForm(false)
                              }}
                            >
                              Done
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                {searchedLand && (
                  <div className="panel land-result-card">
                    <div className="panel-heading">
                      <div>
                        <h2>Land details</h2>
                        <p>Sample record · Not an official land record</p>
                      </div>

                      <span className="status-pill status-green">
                        {searchedLand.verificationStatus}
                      </span>
                    </div>

                    <div className="land-result-grid">
                      <div>
                        <span>Survey number</span>
                        <strong>{searchedLand.surveyNumber}</strong>
                      </div>

                      <div>
                        <span>Owner name</span>
                        <strong>{searchedLand.ownerName}</strong>
                      </div>

                      <div>
                        <span>Village</span>
                        <strong>{searchedLand.village}</strong>
                      </div>

                      <div>
                        <span>Taluk</span>
                        <strong>{searchedLand.taluk}</strong>
                      </div>

                      <div>
                        <span>District</span>
                        <strong>{searchedLand.district}</strong>
                      </div>

                      <div>
                        <span>Land area</span>
                        <strong>{`${searchedLand.areaAcres} acres`}</strong>
                      </div>

                      <div>
                        <span>Boundary data</span>
                        <strong>
                          {searchedLand.boundaryGeojson
                            ? 'Available'
                            : 'Not specified'}
                        </strong>
                      </div>

                      <div>
                        <span>Survey date</span>
                        <strong>
                          {searchedLand.surveyDate || 'Not provided'}
                        </strong>
                      </div>
                    </div>

                    <div className="land-map-section">
                      <h3>Land location map</h3>

                      {searchedLand.boundaryGeojson ? (
                       <div className="land-map-container">
  <LandMap
    surveyNumber={searchedLand.surveyNumber}
    boundaryGeojson={searchedLand.boundaryGeojson}
  />
</div>
                      ) : (
                        <p>
                          Boundary coordinates are not available for this land.
                          Please add valid boundary GeoJSON to display it on the
                          map.
                        </p>
                      )}
                                       </div>

                    {searchedLand.boundaryGeojson && (
                      <HistoricalLandComparison
                        surveyNumber={searchedLand.surveyNumber}
                        boundaryGeojson={searchedLand.boundaryGeojson}
                      />
                    )}
                  </div>
                )}
              </>
            ) : activePage === 'Survey Applications' ? (
              <div className="page-content applications-page">
                <section className="welcome-row applications-heading">
                  <div>
                    <div className="eyebrow">
                      <span className="live-dot" /> APPLICATION MANAGEMENT
                    </div>

                    <h1>My Survey Applications</h1>
                    <p>
                      View and track the progress of your submitted land survey requests.
                    </p>
                  </div>

                  <div className="welcome-actions">
                    <button
                      type="button"
                      className="button-secondary"
                      onClick={() => setApplicationsRefresh((value) => value + 1)}
                      disabled={applicationsLoading}
                    >
                      <RefreshCw
                        size={16}
                        className={applicationsLoading ? 'refresh-spinning' : ''}
                      />
                      Refresh
                    </button>

                    <button
                      type="button"
                      className="button-primary"
                      onClick={() => selectPage('Land Explorer')}
                    >
                      <MapPinned size={17} />
                      New application
                    </button>
                  </div>
                </section>

                {applicationsError ? (
                  <div className="applications-message applications-error" role="alert">
                    <ShieldCheck size={26} />
                    <h2>Unable to load applications</h2>
                    <p>{applicationsError}</p>
                    <button
                      type="button"
                      className="button-primary"
                      onClick={() => setApplicationsRefresh((value) => value + 1)}
                    >
                      <RefreshCw size={16} /> Try again
                    </button>
                  </div>
                ) : applicationsLoading ? (
                  <div className="applications-message" role="status" aria-live="polite">
                    <RefreshCw size={27} className="refresh-spinning" />
                    <h2>Loading applications</h2>
                    <p>Please wait while we retrieve your records.</p>
                  </div>
                ) : myApplications.length === 0 ? (
                  <div className="applications-message">
                    <div className="applications-empty-icon">
                      <FileCheck2 size={30} />
                    </div>
                    <h2>No applications yet</h2>
                    <p>
                      You haven't submitted any survey applications. Your submitted
                      applications will appear here.
                    </p>
                    <button
                      type="button"
                      className="button-primary"
                      onClick={() => selectPage('Land Explorer')}
                    >
                      <MapPinned size={17} /> Find land to get started
                    </button>
                  </div>
                ) : (
                  <>
                    <section className="application-summary-grid" aria-label="Application summary">
                      <article className="application-summary-card">
                        <div className="application-summary-icon summary-blue">
                          <FileCheck2 size={21} />
                        </div>
                        <div>
                          <span>Total applications</span>
                          <strong>{myApplications.length}</strong>
                        </div>
                      </article>

                      <article className="application-summary-card">
                        <div className="application-summary-icon summary-amber">
                          <Clock3 size={21} />
                        </div>
                        <div>
                          <span>Awaiting review</span>
                          <strong>
                            {myApplications.filter(
                              (item) =>
                                item.status === 'submitted' ||
                                item.status === 'under_review',
                            ).length}
                          </strong>
                        </div>
                      </article>

                      <article className="application-summary-card">
                        <div className="application-summary-icon summary-green">
                          <CheckCircle2 size={21} />
                        </div>
                        <div>
                          <span>Approved</span>
                          <strong>
                            {myApplications.filter(
                              (item) => item.status === 'approved',
                            ).length}
                          </strong>
                        </div>
                      </article>
                    </section>

                    <div className="applications-list-heading">
                      <div>
                        <h2>Application history</h2>
                        <p>Your latest submitted requests</p>
                      </div>
                      <span>{myApplications.length} records</span>
                    </div>

                    <div className="applications-list">
                      {myApplications.map((item) => {
                        const statusTone =
                          item.status === 'approved' || item.status === 'completed'
                            ? 'green'
                            : item.status === 'rejected'
                              ? 'red'
                              : item.status === 'scheduled'
                                ? 'blue'
                                : 'amber'

                        const ownerApproval = item.owner_approval_status || 'pending'
                        const approvalTone =
                          ownerApproval === 'approved'
                            ? 'green'
                            : ownerApproval === 'rejected'
                              ? 'red'
                              : 'amber'

                        const parsedDate = item.created_at
                          ? new Date(item.created_at)
                          : null
                        const submittedDate =
                          parsedDate && !Number.isNaN(parsedDate.getTime())
                            ? parsedDate.toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : 'Date unavailable'

                        return (
                          <article className="application-card" key={item.id}>
                            <div className="application-card-top">
                              <div className="application-card-identity">
                                <div className="application-card-icon">
                                  <FileCheck2 size={21} />
                                </div>
                                <div>
                                  <span className="application-number-label">
                                    APPLICATION NUMBER
                                  </span>
                                  <h3>{item.application_number || 'Application number unavailable'}</h3>
                                  <span className="application-date">
                                    <Clock3 size={13} /> Submitted {submittedDate}
                                  </span>
                                </div>
                              </div>

                              <span className={`status-pill status-${statusTone}`}>
                                <i /> {item.status.replace(/_/g, ' ')}
                              </span>
                            </div>

                            <div className="application-card-divider" />

                            <div className="application-details-grid">
                              <div className="application-detail">
                                <span>Survey number</span>
                                <strong>{item.survey_number || 'Not provided'}</strong>
                              </div>
                              <div className="application-detail">
                                <span>Applicant name</span>
                                <strong>{item.applicant_name || 'Not provided'}</strong>
                              </div>
                              <div className="application-detail">
                                <span>Village</span>
                                <strong>{item.village || 'Not provided'}</strong>
                              </div>
                              <div className="application-detail">
                                <span>Taluk / District</span>
                                <strong>
                                  {[item.taluk, item.district].filter(Boolean).join(', ') || 'Not provided'}
                                </strong>
                              </div>
                              <div className="application-detail">
                                <span>Request type</span>
                                <strong>
                                  {item.application_type === 'new_survey'
                                    ? 'New Survey'
                                    : item.application_type === 'resurvey'
                                      ? 'Resurvey'
                                      : item.application_type || 'Not specified'}
                                </strong>
                              </div>
                              <div className="application-detail">
                                <span>Owner approval</span>
                                <strong>
                                  <span className={`status-pill status-${approvalTone}`}>
                                    <i /> {ownerApproval.replace(/_/g, ' ')}
                                  </span>
                                </strong>
                              </div>
                            </div>

                            <div className="application-card-footer">
                              <span>
                                <ShieldCheck size={15} /> Application saved in LandTech
                              </span>
                              <span className={`status-pill status-${statusTone}`}>
                                {item.status.replace(/_/g, ' ')}
                              </span>
                            </div>
                          </article>
                        )
                      })}
                    </div>

                    <p className="applications-disclaimer">
                      LandTech demonstration · Application statuses reflect the data
                      currently stored in the project database.
                    </p>
                  </>
                )}
              </div>

            ) : (
              <>
                <p>
                  {activePage === 'Historical Imagery'
                    ? 'Google Earth Engine integration will provide date-based satellite imagery and land-change analysis when configured.'
                    : `The ${activePage.toLowerCase()} workspace will be connected to LandTech services and verified records.`}
                </p>

                <button
                  className="button-primary"
                  onClick={() => selectPage('Dashboard')}
                >
                  <LayoutDashboard size={17} /> Return to dashboard
                </button>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

function AppWithAuth() {
  return (
    <AuthGate>
      <App />
    </AuthGate>
  )
}

export default AppWithAuth

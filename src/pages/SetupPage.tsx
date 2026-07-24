import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Database,
  Download,
  ExternalLink,
  KeyRound,
  Save,
  Shield,
  Smartphone,
  Trash2,
  Webhook,
} from 'lucide-react'
import { clearSettings, getSettings, saveSettings } from '@/lib/settings'

interface SetupPageProps {
  /** Onboarding = shown as a gate before any settings exist (no back button). */
  onboarding?: boolean
}

export function SetupPage({ onboarding = false }: SetupPageProps) {
  const navigate = useNavigate()
  const current = getSettings()
  const [notionToken, setNotionToken] = useState(current.notionToken)
  const [notionDatabaseId, setNotionDatabaseId] = useState(current.notionDatabaseId)
  const [webhookUrl, setWebhookUrl] = useState(current.webhookUrl)
  const [saved, setSaved] = useState(false)

  const canSave = notionToken.trim().length > 0 && notionDatabaseId.trim().length > 0

  function handleSave() {
    if (!canSave) return
    saveSettings({ notionToken, notionDatabaseId, webhookUrl })
    setSaved(true)
    if (onboarding) {
      navigate('/')
    } else {
      setTimeout(() => setSaved(false), 2500)
    }
  }

  function handleClear() {
    if (!window.confirm('Remove your saved Notion token, database ID, and webhook from this browser?')) {
      return
    }
    clearSettings()
    setNotionToken('')
    setNotionDatabaseId('')
    setWebhookUrl('')
  }

  return (
    <div className="flex flex-col px-4 pt-4 pb-16 max-w-lg mx-auto w-full page-enter">
      {/* Header */}
      <div className="flex items-center gap-3 pt-1 mb-1">
        {!onboarding && (
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="text-muted-foreground p-2 -ml-2 rounded-full transition-colors active:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <div>
          <h1
            className="text-4xl font-bold tracking-tight leading-none"
            style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, letterSpacing: '-0.01em' }}
          >
            {onboarding ? 'Welcome to Gradus' : 'Settings'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {onboarding
              ? 'Connect your own Notion workspace to get started.'
              : 'Manage your Notion and webhook connection.'}
          </p>
        </div>
      </div>

      {/* Security note */}
      <div
        className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 mt-4 text-xs leading-relaxed"
        style={{ background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
      >
        <Shield className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--primary-strong)' }} />
        <p className="text-muted-foreground">
          Your token, database ID, and webhook are stored <strong className="text-foreground">only in this browser</strong> and
          sent straight to Notion through this app. They never touch anyone else's server. Avoid entering them on a shared or
          public computer.
        </p>
      </div>

      {/* Form */}
      <div className="flex flex-col gap-4 mt-5">
        <Field
          label="Notion integration token"
          hint="Starts with ntn_ (or secret_)"
          icon={<KeyRound className="h-3.5 w-3.5" />}
        >
          <input
            type="password"
            value={notionToken}
            onChange={(e) => setNotionToken(e.target.value)}
            placeholder="ntn_xxxxxxxxxxxxxxxxxxxx"
            autoComplete="off"
            spellCheck={false}
            className="setup-input"
          />
        </Field>

        <Field
          label="Notion database ID"
          hint="Paste the ID or the full database URL"
          icon={<Database className="h-3.5 w-3.5" />}
        >
          <input
            type="text"
            value={notionDatabaseId}
            onChange={(e) => setNotionDatabaseId(e.target.value)}
            placeholder="https://notion.so/… or 32-character ID"
            autoComplete="off"
            spellCheck={false}
            className="setup-input"
          />
        </Field>

        <Field
          label="Workout webhook URL"
          hint="Optional — needed only to log workouts from Quick Add"
          icon={<Webhook className="h-3.5 w-3.5" />}
        >
          <input
            type="url"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://your-n8n.example.com/webhook/workout-log"
            autoComplete="off"
            spellCheck={false}
            className="setup-input"
          />
        </Field>
      </div>

      {/* Actions */}
      <button
        onClick={handleSave}
        disabled={!canSave}
        className="flex items-center justify-center gap-2 mt-5 px-4 py-3 rounded-xl text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-40"
        style={{
          background: saved ? 'var(--success-soft)' : 'var(--primary)',
          color: saved ? 'var(--success)' : 'var(--primary-foreground)',
          boxShadow: !saved && canSave ? 'var(--button-shadow)' : 'none',
        }}
      >
        {saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
        {saved ? 'Saved!' : onboarding ? 'Save & continue' : 'Save changes'}
      </button>

      {!onboarding && (current.notionToken || current.notionDatabaseId || current.webhookUrl) && (
        <button
          onClick={handleClear}
          className="flex items-center justify-center gap-2 mt-2.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors active:scale-[0.98]"
          style={{ color: 'var(--danger-fg)', background: 'var(--danger-soft)', border: '1px solid var(--danger-border)' }}
        >
          <Trash2 className="h-4 w-4" />
          Disconnect &amp; clear
        </button>
      )}

      {/* Instructions */}
      <div className="mt-8">
        <p
          className="text-xs font-semibold uppercase tracking-widest mb-3"
          style={{ color: 'var(--section-label)', letterSpacing: '0.1em' }}
        >
          Setup guide
        </p>
        <div className="flex flex-col gap-2.5">
          <Instruction title="1 · Create a Notion integration & get your token" defaultOpen={onboarding}>
            <ol className="setup-list">
              <li>
                Go to{' '}
                <A href="https://www.notion.so/my-integrations">notion.so/my-integrations</A> and click{' '}
                <strong>New integration</strong>.
              </li>
              <li>Give it a name (e.g. “Gradus”), pick your workspace, and set the type to <strong>Internal</strong>.</li>
              <li>Click <strong>Save</strong>, then open the integration and copy its <strong>Internal Integration Secret</strong>.</li>
              <li>Paste that value into the <strong>Notion integration token</strong> field above. It starts with <code>ntn_</code>.</li>
            </ol>
          </Instruction>

          <Instruction title="2 · Create the workout database">
            <p className="setup-p">
              The easiest way is to duplicate the ready-made template — it already has every property set up correctly:
            </p>
            <a
              href="https://watery-sea-130.notion.site/3a7f5a925c3a8011adc4d95c0644a392?v=113f5a925c3a823bb44708c9d925549b"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium mt-1 mb-3 transition-colors active:scale-[0.98]"
              style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)', border: '1px solid var(--primary-border)' }}
            >
              <ExternalLink className="h-4 w-4" />
              Open the Gradus template
            </a>
            <ol className="setup-list">
              <li>Open the template link, then click <strong>Duplicate</strong> (top-right) to copy it into your own workspace.</li>
              <li>That's it — the copied database already has the right properties. Continue to step 3 to get its ID.</li>
            </ol>
            <p className="setup-p" style={{ marginTop: '0.75rem' }}>
              Prefer to build it yourself? Create a database (table) with these properties — names and types must match exactly:
            </p>
            <ul className="setup-list">
              <li><strong>Name</strong> — Title (the exercise name)</li>
              <li><strong>Date</strong> — Date</li>
              <li><strong>Weight</strong> — Number</li>
              <li><strong>Reps</strong> — Number</li>
              <li><strong>Unit</strong> — Select (add options <code>lb</code> and <code>kg</code>)</li>
              <li><strong>Location</strong> — Text (rich text)</li>
              <li><strong>Volume</strong> — Formula → <code>prop("Weight") * prop("Reps")</code> <span className="text-muted-foreground">(optional)</span></li>
              <li><strong>Notes</strong> — Text <span className="text-muted-foreground">(optional)</span></li>
            </ul>
          </Instruction>

          <Instruction title="3 · Find your database ID">
            <ol className="setup-list">
              <li>Open the database as a full page in Notion.</li>
              <li>
                Copy the page URL. It looks like{' '}
                <code className="break-all">notion.so/workspace/<strong>32characterid</strong>?v=…</code>
              </li>
              <li>
                The 32-character block before <code>?v=</code> is your database ID. Paste the whole URL into the field above —
                Gradus extracts the ID automatically.
              </li>
            </ol>
          </Instruction>

          <Instruction title="4 · Share the database with your integration">
            <p className="setup-p">This is the step people miss — without it the token can't read your data.</p>
            <ol className="setup-list">
              <li>Open your database in Notion.</li>
              <li>Click the <strong>•••</strong> menu (top-right) → <strong>Connections</strong> (or “Add connections”).</li>
              <li>Search for the integration you created in step 1 and select it.</li>
              <li>Confirm access. The integration can now read and write rows in this database.</li>
            </ol>
          </Instruction>

          <Instruction title="5 · Set up the logging webhook (optional)">
            <p className="setup-p">
              Quick Add turns plain text like “bench press 3x8 at 135” into Notion rows by calling a webhook. Gradus uses{' '}
              <A href="https://n8n.io">n8n</A> with an OpenAI node to parse the text. Import the ready-made workflow below,
              then connect your own Notion, OpenAI, and (optionally) Telegram credentials.
            </p>
            <a
              href="/gradus-n8n-workflow.json"
              download="gradus-n8n-workflow.json"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium mt-1 mb-3 transition-colors active:scale-[0.98]"
              style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)', border: '1px solid var(--primary-border)' }}
            >
              <Download className="h-4 w-4" />
              Download n8n workflow
            </a>
            <ol className="setup-list">
              <li>In n8n, choose <strong>Import from File</strong> and select the downloaded JSON.</li>
              <li>Open the <strong>Create Notion Row</strong> node, connect your Notion credential, and select your database.</li>
              <li>Connect an OpenAI credential on the <strong>Parse Workout (GPT)</strong> node.</li>
              <li>
                The <strong>Telegram</strong> nodes are optional — delete them if you only log from the website. The website only
                needs the <strong>Webhook Trigger</strong> branch.
              </li>
              <li>
                Activate the workflow, then copy the <strong>Production URL</strong> from the Webhook Trigger node into the{' '}
                <strong>Workout webhook URL</strong> field above.
              </li>
            </ol>
          </Instruction>

          <Instruction title="6 · Install Gradus as an app (optional)">
            <p className="setup-p">
              <span className="inline-flex items-center gap-1 align-middle">
                <Smartphone className="h-3.5 w-3.5" style={{ color: 'var(--primary-strong)' }} />
              </span>{' '}
              Gradus is a Progressive Web App, so you can add it to your home screen and launch it full-screen like a native app.
            </p>
            <p className="setup-p"><strong>iPhone / iPad (Safari)</strong></p>
            <ol className="setup-list">
              <li>Open Gradus in <strong>Safari</strong> (Add to Home Screen isn't available in other iOS browsers).</li>
              <li>Tap the <strong>Share</strong> button (the square with an up arrow).</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
            </ol>
            <p className="setup-p" style={{ marginTop: '0.75rem' }}><strong>Android (Chrome)</strong></p>
            <ol className="setup-list">
              <li>Open Gradus in <strong>Chrome</strong>.</li>
              <li>Tap the <strong>⋮</strong> menu (top-right).</li>
              <li>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) and confirm.</li>
            </ol>
            <p className="setup-p" style={{ marginTop: '0.75rem' }}><strong>Desktop (Chrome / Edge)</strong></p>
            <ol className="setup-list">
              <li>Look for the <strong>install icon</strong> in the address bar, or open the <strong>⋮</strong> menu.</li>
              <li>Choose <strong>Install Gradus</strong>.</li>
            </ol>
          </Instruction>
        </div>
      </div>
    </div>
  )
}

function Field({
  label,
  hint,
  icon,
  children,
}: {
  label: string
  hint: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-center gap-1.5 text-sm font-semibold">
        <span style={{ color: 'var(--primary-strong)' }}>{icon}</span>
        {label}
      </span>
      {children}
      <span className="text-xs text-muted-foreground">{hint}</span>
    </label>
  )
}

function Instruction({
  title,
  defaultOpen = false,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center justify-between w-full text-left px-4 py-3 gap-3"
      >
        <span className="text-sm font-semibold">{title}</span>
        <ChevronDown
          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform"
          style={{ transform: open ? 'rotate(180deg)' : 'none' }}
        />
      </button>
      {open && <div className="px-4 pb-4 pt-0.5 text-sm leading-relaxed">{children}</div>}
    </div>
  )
}

function A({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-0.5 font-medium underline underline-offset-2"
      style={{ color: 'var(--primary-strong)' }}
    >
      {children}
      <ExternalLink className="h-3 w-3" />
    </a>
  )
}

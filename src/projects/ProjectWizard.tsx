import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Clapperboard, FilePenLine, FileText, Info, Wallet } from 'lucide-react'
import { availableCash, genres } from '../sim/index'
import { audienceFit } from '../sim/selectors'
import type { Audience, Genre, Rating, Script } from '../sim/index'
import type { ProjectScreenProps } from './Projects'
import { amount, Crumbs, Panel, Poster, scriptArt } from './project-ui'

const ratings: Rating[] = ['G', 'PG', 'PG-13', 'R']
const audiences: Audience[] = ['Mainstream', 'Families', 'Genre fans', 'Prestige']
const steps = ['Creative brief', 'Production budget', 'Review draft']

export default function ProjectWizard({
  state,
  act,
  navigate,
  script,
}: ProjectScreenProps & { script?: Script }) {
  const [step, setStep] = useState(0)
  const [title, setTitle] = useState(script?.title ?? '')
  const [genre, setGenre] = useState<Genre>(script?.genre ?? 'Drama')
  const [logline, setLogline] = useState(script?.logline ?? '')
  const [rating, setRating] = useState<Rating>('PG-13')
  const [target, setTarget] = useState<Audience>('Mainstream')
  const [budgetDollars, setBudgetDollars] = useState(String((script?.budget ?? 300_000_000) / 100))
  const budget = Math.round(Number(budgetDollars) * 100)
  const development = Math.round(budget * 0.08)
  const chooseScreenplay = () => navigate('/projects/new')
  const next = () => {
    if (step < 2) setStep(step + 1)
    else if (
      act({
        type: 'CREATE_PROJECT',
        scriptId: script?.id ?? 'original',
        title: title.trim(),
        genre,
        logline: logline.trim(),
        budget,
        rating,
        targetAudience: target,
      })
    ) {
      navigate('/projects/film-' + (state.projects.length + 1))
    }
  }
  return (
    <>
      <Crumbs go={() => navigate('/projects')} current="New project" />
      <header className="project-heading">
        <div>
          <h1>New project</h1>
          <p>
            {script
              ? 'Prepare a production brief for your selected screenplay.'
              : 'Develop an original screenplay for your studio.'}
          </p>
        </div>
      </header>
      <div className="project-steps" aria-label="Draft steps">
        {steps.map((s, i) => (
          <span
            key={s}
            className={step === i ? 'current' : ''}
            aria-current={i === step ? 'step' : undefined}
          >
            <b>{i < step ? <Check size={13} /> : i + 1}</b>
            {s}
          </span>
        ))}
      </div>
      <form
        className="project-wizard"
        onSubmit={(e) => {
          e.preventDefault()
          next()
        }}
      >
        <div className="project-columns">
          <Panel
            title={steps[step]}
            icon={step === 0 ? <FilePenLine /> : step === 1 ? <Wallet /> : <FileText />}
          >
            {step === 0 && (
              <div className="project-form">
                <label className="project-field">
                  Working title
                  <input
                    autoFocus
                    value={title}
                    maxLength={80}
                    onChange={(e) => setTitle(e.target.value)}
                    pattern=".*\S.*"
                    required
                    placeholder="Enter a film title"
                  />
                </label>
                <label className="project-field">
                  Logline
                  <textarea
                    value={logline}
                    maxLength={400}
                    onChange={(e) => setLogline(e.target.value)}
                    placeholder="Who wants what, and what stands in their way?"
                  />
                </label>
                <div className="project-fields">
                  <label className="project-field">
                    Genre
                    <select value={genre} onChange={(e) => setGenre(e.target.value as Genre)}>
                      {genres.map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </label>
                  <label className="project-field">
                    Target rating
                    <select value={rating} onChange={(e) => setRating(e.target.value as Rating)}>
                      {ratings.map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                  <label className="project-field">
                    Target audience
                    <select value={target} onChange={(e) => setTarget(e.target.value as Audience)}>
                      {audiences.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="project-muted">
                  Audience fit: {audienceFit(genre, target, rating)}/100. Genre, rating and audience choices
                  affect opening demand and word of mouth.
                </p>
              </div>
            )}
            {step === 1 && (
              <div className="project-form">
                <label className="project-field">
                  Production budget in dollars
                  <input
                    type="number"
                    autoFocus
                    value={budgetDollars}
                    onChange={(e) => setBudgetDollars(e.target.value)}
                    min={1_000_000}
                    max={250_000_000}
                    step={1}
                    required
                  />
                </label>
                <p className="project-muted">
                  Set the planned production scale. Development uses 8% of this budget. Talent, rental and the
                  eventual campaign will be itemized in project finance.
                </p>
                <dl className="project-terms">
                  <div>
                    <dt>Development authorization</dt>
                    <dd>{amount(development || 0)}</dd>
                  </div>
                  <div>
                    <dt>Studio funds available to commit</dt>
                    <dd>{amount(availableCash(state))}</dd>
                  </div>
                </dl>
              </div>
            )}
            {step === 2 && (
              <div className="project-stack">
                <dl className="project-terms">
                  <div>
                    <dt>Working title</dt>
                    <dd>{title}</dd>
                  </div>
                  <div>
                    <dt>Genre and rating</dt>
                    <dd>
                      {genre} · {rating}
                    </dd>
                  </div>
                  <div>
                    <dt>Audience</dt>
                    <dd>{target}</dd>
                  </div>
                  <div>
                    <dt>Production budget</dt>
                    <dd>{amount(budget)}</dd>
                  </div>
                  <div>
                    <dt>Due now</dt>
                    <dd>$0</dd>
                  </div>
                </dl>
                <div className="project-guide">
                  <Info />
                  <span>
                    Creating a draft adds it to your slate. You’ll authorize development and contracts from
                    the project page.
                  </span>
                </div>
              </div>
            )}
          </Panel>
          <Panel title={script ? 'Selected screenplay' : 'Original screenplay'} icon={<Clapperboard />}>
            <div className="project-stack">
              {script && (
                <div className="project-script-art">
                  <Poster art={scriptArt(script.title)} />
                </div>
              )}
              <div>
                <h3>{title.trim() || 'Untitled film'}</h3>
                {logline.trim() && (
                  <p className="project-muted" style={{ marginTop: 6 }}>
                    {logline}
                  </p>
                )}
              </div>
              <div className="project-inline">
                <span className="project-chip accent">{genre}</span>
                <span className="project-chip">{rating}</span>
              </div>
              <button type="button" className="project-text-btn" onClick={chooseScreenplay}>
                Choose another screenplay
              </button>
            </div>
          </Panel>
        </div>
        <div className="project-form-actions">
          <button
            type="button"
            className="project-btn"
            onClick={() => (step === 0 ? chooseScreenplay() : setStep(step - 1))}
          >
            <ArrowLeft size={15} />
            Back
          </button>
          <button type="submit" className="project-btn primary">
            {step === 2 ? (
              <>
                <Check size={16} />
                Create draft
              </>
            ) : (
              <>
                Continue
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </div>
      </form>
    </>
  )
}

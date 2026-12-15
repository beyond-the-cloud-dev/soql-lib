import React, { useEffect, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import CodeBlock from '@theme/CodeBlock';
import styles from './AiSkillExample.module.css';

const COMMAND = 'npx skills add beyond-the-cloud-dev/soql-lib';
const LINE_MS = 90;

// Both versions were compiled and tested in a scratch org. Do the same when you change them.
const BEFORE = `String query = 'SELECT Id, Name FROM Account';

if (String.isNotBlank(industry)) {
    query += ' WHERE Industry = :industry';
}

query += ' ORDER BY Name LIMIT 50';

List<Account> accounts = Database.query(
    query,
    AccessLevel.USER_MODE
);`;

const AFTER = `List<Account> accounts = SOQL.of(Account.SObjectType)
    .with(Account.Id, Account.Name)
    .whereAre(
        SOQL.Filter.with(Account.Industry)
            .equal(industry)
            .ignoreWhen(String.isBlank(industry))
    )
    .orderBy(Account.Name)
    .setLimit(50)
    .toList();`;

const PANELS = {
    before: {
        title: 'Standard Apex',
        thought: 'The filter is optional. I build the query as a string and add WHERE only when there is an industry.',
        code: BEFORE
    },
    after: {
        title: 'With the SOQL Lib skill',
        skill: 'soql-lib-query-builder',
        thought: 'The filter is optional. SOQL Lib can skip it with ignoreWhen.',
        code: AFTER
    }
};

const linesOf = key => PANELS[key].code.split('\n').length;

function Icon({ d, size = 18, box = 24, solid = false, className = '' }) {
    return (
        <svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} fill={solid ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={solid || box === 16 ? 2 : 1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`flex-none ${className}`}>
            <path d={d} />
        </svg>
    );
}

// Steps: empty, sending, thinking, reasoning, writing, done
function useAgentRun() {
    // The server renders the finished run, so the code is there without JavaScript
    const [step, setStep] = useState('done');
    const [ready, setReady] = useState({ before: true, after: true });
    const box = useRef(null);
    const run = useRef({ timers: [], calm: false, step: 'done', stopWatching: () => {} }).current;
    run.step = step;

    const clear = () => {
        run.timers.forEach(clearTimeout);
        run.timers = [];
    };
    const later = (ms, action) => run.timers.push(setTimeout(action, ms));
    const empty = () => {
        setStep('empty');
        setReady({ before: false, after: false });
    };
    const finish = () => {
        clear();
        setStep('done');
        setReady({ before: true, after: true });
    };
    const play = () => {
        clear();
        if (run.calm) {
            finish();
            return;
        }

        const before = linesOf('before') * LINE_MS;
        const after = linesOf('after') * LINE_MS;

        empty();
        setStep('sending');
        later(300, () => setStep('thinking'));
        later(1500, () => setStep('reasoning'));
        later(2800, () => {
            setStep('writing');
            later(before, () => setReady(current => ({ ...current, before: true })));
            later(after, () => setReady(current => ({ ...current, after: true })));
            later(Math.max(before, after) + 50, finish);
        });
    };

    useEffect(() => {
        run.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (run.calm) {
            return undefined;
        }

        // Plays once, when the prompt scrolls into the upper part of the window
        const watchScroll = () => {
            if (!box.current) {
                return;
            }

            const top = box.current.getBoundingClientRect().top;

            if (document.documentElement.scrollHeight <= window.innerHeight + 1) {
                finish();
            } else if (top < window.innerHeight * 0.6) {
                run.stopWatching();
                play();
            } else if (top < window.innerHeight && run.step === 'done') {
                empty();
            }
        };

        run.stopWatching = () => {
            window.removeEventListener('scroll', watchScroll);
            window.removeEventListener('resize', watchScroll);
        };
        window.addEventListener('scroll', watchScroll, { passive: true });
        window.addEventListener('resize', watchScroll);
        watchScroll();

        return () => {
            run.stopWatching();
            clear();
        };
    }, []);

    const isRunning = step !== 'empty' && step !== 'done';
    const playOrSkip = () => {
        run.stopWatching();
        if (isRunning) {
            finish();
        } else {
            play();
        }
    };

    return { box, step, ready, isRunning, playOrSkip };
}

function Panel({ panel, lines, step, ready }) {
    const accent = panel.skill ? 'text-sky-700 dark:text-sky-300' : 'text-gray-600 dark:text-gray-300';

    return (
        <div style={{ '--lines': lines }} className={`${styles.panel} flex min-w-0 flex-col overflow-hidden rounded-2xl border border-solid ${panel.skill ? 'border-sky-600' : 'border-gray-300 dark:border-gray-700'}`}>
            <div className={`flex items-center justify-between gap-4 px-5 py-3 text-sm ${accent}`}>
                <h3 className="m-0 text-sm font-semibold">{panel.title}</h3>
                <span className={`${styles.fades} flex flex-none items-center gap-2`}>
                    {ready ? <Icon d="M3 8.5l3.5 3.5L13 4.5" size={14} box={16} /> : <Icon d="M8 2a6 6 0 1 1-6 6" size={14} box={16} className={styles.spin} />}
                    {ready ? 'Done' : 'Working'}
                </span>
            </div>

            <div className={`${styles.talk} flex flex-col gap-2.5 bg-gray-100 dark:bg-gray-800 px-5 py-4 text-sm leading-[22px]`}>
                <div className={`${styles.fades} flex min-h-[24px] items-center gap-2.5`}>
                    <Icon d={panel.skill ? 'M5 19.5V5.5A2.5 2.5 0 0 1 7.5 3H19v18H7a2 2 0 0 1 0-4h12' : 'M3.5 12a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0M6 18 18 6'} />
                    {panel.skill ? (
                        <span>
                            Loaded skill <code className="rounded-md border-0 bg-sky-100 dark:bg-sky-950 px-2 py-0.5 text-[13px] text-sky-800 dark:text-sky-300">{panel.skill}</code>
                        </span>
                    ) : (
                        <span>No skill loaded</span>
                    )}
                </div>
                <div className="flex min-h-[44px] gap-2.5">
                    <Icon d="M4 5h16v11H10l-4 4v-4H4zM8.5 10.5v.01M12 10.5v.01M15.5 10.5v.01" className={`${styles.fades} mt-0.5`} />
                    <p className="relative m-0 min-w-0">
                        {step === 'thinking' && <span className={`${styles.pulse} font-medium text-gray-900 dark:text-white`}>Thinking…</span>}
                        <span className={styles.reason}>{panel.thought}</span>
                    </p>
                </div>
            </div>

            <CodeBlock language="apex" className={`${styles.code} !mb-0 flex-1 !rounded-none [&>div]:h-full`}>{panel.code}</CodeBlock>
        </div>
    );
}

export default function AiSkillExample() {
    const [copied, setCopied] = useState(false);
    const timer = useRef();
    const { box, step, ready, isRunning, playOrSkip } = useAgentRun();

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(COMMAND);
        } catch {
            return;
        }
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1600);
        window.gtag?.('event', 'copy_skill_install', { library: 'soql-lib' });
    };

    return (
        <section className="mt-20 px-6 lg:px-8" aria-labelledby="ai-skills">
            <div className="mx-auto max-w-7xl">
                <div className="text-center mb-6">
                    <h2 id="ai-skills" className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl mb-4">
                        Your AI agent can write SOQL Lib code
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-0">
                        Add the free skills, and Claude Code, Cursor, Codex or GitHub Copilot knows the library.
                    </p>
                </div>

                <div className="mb-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                    <div className="flex min-w-0 max-w-full items-center gap-3 rounded-md bg-gray-100 dark:bg-gray-800 py-1 pl-4 pr-1">
                        <code className="min-w-0 overflow-x-auto whitespace-nowrap border-0 bg-transparent p-0 text-sm">{COMMAND}</code>
                        <button type="button" onClick={copy} aria-label="Copy the command" className="min-h-[44px] min-w-[76px] flex-none cursor-pointer rounded border-0 bg-gray-300 dark:bg-gray-700 px-4 text-sm font-semibold text-gray-900 dark:text-white">
                            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
                        </button>
                    </div>
                    <Link to="/ai-skills#install" className="inline-flex min-h-[44px] items-center text-sm font-semibold">How to install →</Link>
                </div>

                <div ref={box} className={`mb-4 flex flex-col gap-3 rounded-2xl border border-solid border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 py-4 pl-5 pr-4 ${step === 'sending' ? styles.sending : ''}`}>
                    <p className="m-0 text-lg text-gray-900 dark:text-white">Get accounts by industry, or all of them when no industry is picked.</p>
                    <div className="flex items-center justify-between gap-4">
                        <span className="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-300">
                            <Icon d="M7 8h10a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3zM12 8V3.5M9 13v1.5M15 13v1.5M2 12.5v2.5M22 12.5v2.5" size={20} />
                            Your AI agent
                        </span>
                        <button type="button" onClick={playOrSkip} aria-label={isRunning ? 'Skip to the code' : 'Play the example'} className={`inline-flex min-h-[44px] min-w-[96px] flex-none cursor-pointer items-center justify-center gap-2 rounded-full border-0 px-4 text-sm font-semibold text-white ${isRunning ? 'bg-gray-600' : 'bg-sky-700'}`}>
                            <Icon d={isRunning ? 'M6 6v12l9-6zM19 6v12' : 'M8 5.5v13l10.5-6.5z'} solid />
                            {isRunning ? 'Skip' : 'Play'}
                        </button>
                    </div>
                </div>

                <div className={`grid grid-cols-1 gap-4 lg:grid-cols-2 ${step === 'sending' ? styles.sendingStep : styles[step]}`}>
                    {Object.keys(PANELS).map(key => (
                        <Panel key={key} panel={PANELS[key]} lines={linesOf(key)} step={step} ready={ready[key]} />
                    ))}
                </div>
            </div>
        </section>
    );
}

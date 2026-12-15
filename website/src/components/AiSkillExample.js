import React, { useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import CodeBlock from '@theme/CodeBlock';

const COMMAND = 'npx skills add beyond-the-cloud-dev/soql-lib';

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

function Panel({ title, code, highlighted }) {
    return (
        <div className="flex min-w-0 flex-col">
            <h3 className={`text-sm font-semibold mb-3 ${highlighted ? 'text-sky-700 dark:text-sky-300' : 'text-gray-600 dark:text-gray-300'}`}>{title}</h3>
            <CodeBlock language="apex" className="!mb-0 flex-1 [&>div]:h-full [&_pre]:h-full">{code}</CodeBlock>
        </div>
    );
}

export default function AiSkillExample() {
    const [copied, setCopied] = useState(false);
    const timer = useRef();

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
                <div className="text-center mb-10">
                    <h2 id="ai-skills" className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl mb-4">
                        Your AI agent can write SOQL Lib code
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-0">
                        Add the free skills, and Claude Code, Cursor, Codex or GitHub Copilot knows the library.
                    </p>
                </div>

                <p className="rounded-2xl bg-gray-100 dark:bg-gray-800 px-6 py-4 mb-6 text-gray-900 dark:text-white">
                    <span className="text-gray-600 dark:text-gray-300">You ask: </span>
                    Get accounts by industry, or all of them when no industry is picked.
                </p>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <Panel title="Standard Apex" code={BEFORE} />
                    <Panel title="With the SOQL Lib skill" code={AFTER} highlighted />
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
                    <div className="flex min-w-0 max-w-full items-center gap-3 rounded-md bg-gray-100 dark:bg-gray-800 py-1 pl-4 pr-1">
                        <code className="min-w-0 overflow-x-auto whitespace-nowrap border-0 bg-transparent p-0 text-sm">{COMMAND}</code>
                        <button type="button" onClick={copy} aria-label="Copy the command" className="min-h-[44px] min-w-[76px] flex-none cursor-pointer rounded border-0 bg-gray-300 dark:bg-gray-700 px-4 text-sm font-semibold text-gray-900 dark:text-white">
                            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
                        </button>
                    </div>
                    <Link to="/ai-skills" className="inline-flex min-h-[44px] items-center text-sm font-semibold">See the skills →</Link>
                </div>
            </div>
        </section>
    );
}

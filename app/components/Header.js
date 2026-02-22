'use client';

export default function Header() {
    return (
        <header className="app-header">
            <div className="app-logo">
                <div className="app-logo-icon">F</div>
                <span className="app-logo-text">FOXO Playbook</span>
                <span className="app-logo-subtitle">MODE v1.0</span>
            </div>
            <div className="header-actions">
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>
                    Foundation + 3 Agents · Anti-Hallucination Engineered
                </span>
            </div>
        </header>
    );
}

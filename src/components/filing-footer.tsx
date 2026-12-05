export function FilingFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`site-filing-footer ${className}`}>
      <a href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer">
        湘ICP备2026042264号-1
      </a>
    </footer>
  );
}

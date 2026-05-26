import styles from './Header.module.css'

export default function Header({ title, currentPage, totalPages, onPageChange, onBack, onSignOut }) {
  return (
    <header className={styles.header}>
      <button className={styles.logo} onClick={onBack}>One Copy</button>

      <div className={styles.center}>
        <button
          className={styles.pageNav}
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 0}
          aria-label="이전 페이지"
        >‹</button>
        <div className={styles.titleGroup}>
          <span className={styles.title}>{title}</span>
          <span className={styles.pageNum}>{currentPage + 1} · {totalPages}</span>
        </div>
        <button
          className={styles.pageNav}
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages - 1}
          aria-label="다음 페이지"
        >›</button>
      </div>

      <button className={styles.signOut} onClick={onSignOut}>logout</button>
    </header>
  )
}

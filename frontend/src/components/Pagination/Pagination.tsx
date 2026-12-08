import { getPaginationWindow } from './utils/pagination';
import styles from './Pagination.module.css';

type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPrevious: () => void;
  onNext: () => void;
  isPrevDisabled: boolean;
  isNextDisabled: boolean;
};

export function Pagination({
  page,
  totalPages,
  onPageChange,
  onPrevious,
  onNext,
  isPrevDisabled,
  isNextDisabled,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const paginationWindow = getPaginationWindow(page, totalPages);

  return (
    <nav className={styles.pagination} aria-label="Transaction pages">
      <button
        type="button"
        className={styles.pageButton}
        onClick={onPrevious}
        disabled={isPrevDisabled}
        aria-label="Previous page"
        aria-disabled={isPrevDisabled}
      >
        &lsaquo;
      </button>
      {paginationWindow.map((item, index) =>
        item === 'ellipsis' ? (
          <span
            key={`ellipsis-${index}`}
            className={styles.paginationEllipsis}
            aria-hidden="true"
          >
            &hellip;
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={`${styles.pageButton} ${
              item === page ? styles.activePage : ''
            }`}
            onClick={() => onPageChange(item)}
            aria-disabled={item === page}
            aria-current={item === page ? 'page' : undefined}
            aria-label={`Go to page ${item + 1}`}
          >
            {item + 1}
          </button>
        ),
      )}
      <button
        type="button"
        className={styles.pageButton}
        onClick={onNext}
        disabled={isNextDisabled}
        aria-label="Next page"
        aria-disabled={isNextDisabled}
      >
        &rsaquo;
      </button>
    </nav>
  );
}

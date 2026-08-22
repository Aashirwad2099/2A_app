import type { ReactNode } from 'react';
import { BottomNav } from './BottomNav';
import { Header } from './Header';
import styles from './AppShell.module.css';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <Header />
      <div className={styles.content}>{children}</div>
      <BottomNav />
    </div>
  );
}

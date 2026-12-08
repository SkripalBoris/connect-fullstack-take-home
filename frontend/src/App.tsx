import { BalanceOverview } from './components/BalanceOverview/BalanceOverview';
import { ThemeToggle } from './components/ThemeToggle/ThemeToggle';
import { ThemeProvider } from './theme/ThemeContext';
import './App.css';

const SUPPLIER_ID = 1001;

function App() {
  return (
    <main className="app">
      <ThemeProvider>
        <header className="appHeader">
          <ThemeToggle />
        </header>
        <BalanceOverview supplierId={SUPPLIER_ID} />
      </ThemeProvider>
    </main>
  );
}

export default App;

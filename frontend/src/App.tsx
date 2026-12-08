import { BalanceOverview } from './components/BalanceOverview/BalanceOverview';
import { ThemeProvider } from './theme/ThemeContext';
import './App.css';

const SUPPLIER_ID = 1001;

function App() {
  return (
    <main className="app">
      <ThemeProvider>
        <BalanceOverview supplierId={SUPPLIER_ID} />
      </ThemeProvider>
    </main>
  );
}

export default App;

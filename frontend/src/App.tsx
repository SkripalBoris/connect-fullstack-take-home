import { BalanceOverview } from './components/BalanceOverview/BalanceOverview';
import { ThemeToggle } from './components/ThemeToggle/ThemeToggle';
import { ThemeProvider } from './theme/ThemeContext';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import './App.css';

const SUPPLIER_ID = 1001;

function RedirectToRoot() {
  const { search } = useLocation();
  return <Navigate to={{ pathname: '/', search }} replace />;
}

function App() {
  return (
    <main className="app">
      <ThemeProvider>
        <header className="appHeader">
          <ThemeToggle />
        </header>
        <Routes>
          <Route path="/" element={<BalanceOverview supplierId={SUPPLIER_ID} />} />
          <Route path="*" element={<RedirectToRoot />} />
        </Routes>
      </ThemeProvider>
    </main>
  );
}

export default App;

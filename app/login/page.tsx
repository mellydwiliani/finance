import type { Metadata } from 'next';
import LoginForm from './LoginForm';

export const metadata: Metadata = { title: 'Masuk' };

export default function LoginPage() {
  return (
    <div className="login-wrap">
      <div className="card login-card">
        <div className="logo-mark">
          <div className="logo-icon">K</div>
          <span className="logo-text">Keuangan</span>
        </div>
        <p className="sub">Masukkan password untuk membuka catatan.</p>
        <LoginForm />
      </div>
    </div>
  );
}

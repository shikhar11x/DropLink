import { Link } from 'react-router-dom';
import { Logo } from './Icons.jsx';

export default function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <Logo />
      <span>Drop<span className="text-gradient">Link</span></span>
    </Link>
  );
}
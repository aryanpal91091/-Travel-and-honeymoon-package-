import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E6F7F5] text-[#20B8A9]">
        <Compass className="h-9 w-9" />
      </div>
      <h1 className="mt-5 font-display text-5xl font-extrabold text-[#123B5D]">404</h1>
      <p className="mt-2 font-display text-xl font-bold text-[#172B4D]">
        Looks like you wandered off the map!
      </p>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        The page you’re looking for doesn’t exist or may have been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary">
          Return Home
        </Link>
        <Link to="/packages" className="btn-outline">
          Explore Packages
        </Link>
      </div>
    </div>
  );
}

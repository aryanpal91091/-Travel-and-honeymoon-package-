import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { CompareProvider } from '../context/CompareContext';
import { AppRoutes } from '../App';

vi.mock('../services/api', () => ({
  api: {
    get: vi.fn().mockResolvedValue({ data: {} }),
    post: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    interceptors: { request: { use: vi.fn() } },
  },
  getApiErrorMessage: (_e: unknown, fb = 'Error') => fb,
}));

function renderRoute(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ToastProvider>
        <AuthProvider>
          <CompareProvider>
            <AppRoutes />
          </CompareProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('WanderWise AI Frontend Routes & Core UI', () => {
  it('renders Home page hero and navigation links', async () => {
    renderRoute('/');
    expect(await screen.findByText('Your Next Adventure Starts Here.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Destinations' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Packages' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Compare' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Mobile Bottom Navigation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Popular Destinations' })).toBeInTheDocument()
    );
  });

  it('renders Login page with split layout and inputs', async () => {
    renderRoute('/login');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('renders Register page with password confirmation & terms checkbox', () => {
    renderRoute('/register');
    expect(screen.getByRole('heading', { name: 'Create Your Account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Full Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument();
  });

  it('renders Honeymoon Packages page with enquiry form', async () => {
    renderRoute('/honeymoon');
    expect(await screen.findByText('Romantic Escapes Crafted Just for Two')).toBeInTheDocument();
    expect(screen.getByText('Personalized Honeymoon Enquiry')).toBeInTheDocument();
  });

  it('renders 404 NotFound page for unknown routes', () => {
    renderRoute('/unknown-route-xyz');
    expect(screen.getByText('404')).toBeInTheDocument();
  });
});

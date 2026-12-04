import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '../i18n';
import { AuthProvider } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { GigCard } from '../components/GigCard';
import { LocationMapCard } from '../components/LocationMapCard';
import { LoginPage } from '../pages/public/AuthPages';
import { HomePage } from '../pages/public/HomePage';
import { api } from '../services/api';
import type { Gig } from '../types';

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('BharatSkill-Grid Frontend Component & Validation Tests', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Header and switches language EN -> বাংলা -> हिन्दी', async () => {
    renderWithProviders(<Header />);

    expect(screen.getByText(/Bharat/i)).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Select Language'));
    fireEvent.click(screen.getByRole('menuitem', { name: /বাংলা/i }));
    await waitFor(() => {
      expect(screen.getByText('কাজ খুঁজুন')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Select Language'));
    fireEvent.click(screen.getByRole('menuitem', { name: /हिन्दी/i }));
    await waitFor(() => {
      expect(screen.getByText('काम खोजें')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Select Language'));
    fireEvent.click(screen.getByRole('menuitem', { name: /English/i }));
  });

  it('renders GigCard with budget, district, match score, and Voice-to-Bid link', () => {
    const sampleGig: Gig = {
      id: 10,
      clientId: 2,
      categoryId: 2,
      title: 'Bankura Terracotta Photography',
      description: 'Photograph 20 terracotta horses.',
      projectType: 'hybrid',
      budgetMinInr: 4000,
      budgetMaxInr: 6500,
      state: 'West Bengal',
      district: 'Bankura',
      deadline: new Date().toISOString(),
      status: 'open',
      applicantsCount: 3,
      createdAt: new Date().toISOString(),
      category: { id: 2, nameEn: 'Handicrafts and Art', nameBn: 'হস্তশিল্প', nameHi: 'हस्तशिल्प' },
      client: { id: 2, name: 'Bengal Roots', avgRating: 4.9, isVerified: true },
      skills: [{ nameEn: 'Catalog Photography' }],
    };

    renderWithProviders(
      <GigCard
        gig={sampleGig}
        matchScore={85}
        matchReasons={['Located in your district (Bankura)']}
      />
    );

    expect(screen.getByText('Bankura Terracotta Photography')).toBeInTheDocument();
    expect(screen.getByText('85% Match')).toBeInTheDocument();
    expect(screen.getByText(/Bankura, West Bengal/)).toBeInTheDocument();
  });

  it('renders LocationMapCard fallback cleanly without Google Maps API key', () => {
    render(
      <LocationMapCard
        district="Birbhum"
        state="West Bengal"
        city="Bolpur"
        pincode="731204"
        lat={23.6687}
        lng={87.6828}
      />
    );

    expect(screen.getByText(/Bolpur, Birbhum, West Bengal/)).toBeInTheDocument();
    expect(screen.getByText(/Location Card/)).toBeInTheDocument();
  });

  it('validates LoginPage form using Zod before submission', async () => {
    renderWithProviders(<LoginPage />);

    const submitBtn = screen.getByRole('button', { name: /Sign In/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/Password is required/i)).toBeInTheDocument();
    });
  });

  it('shows Create Free Account CTA section only for guests and hides it for logged-in users', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users/me') {
        throw new Error('Unauthorized');
      }
      return { data: { data: [] } } as any;
    });

    const { unmount } = renderWithProviders(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('Create Free Account')).toBeInTheDocument();
    });
    unmount();

    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users/me') {
        return {
          data: {
            data: {
              user: {
                id: 1,
                name: 'Arjun Mondal',
                email: 'arjun@example.in',
                role: 'worker',
                activeViewRole: 'worker',
                preferredLanguage: 'en',
              },
              workerProfile: null,
              clientProfile: null,
              skills: [],
              badges: [],
            },
          },
        } as any;
      }
      return { data: { data: [] } } as any;
    });

    renderWithProviders(<HomePage />);
    await waitFor(() => {
      expect(screen.getByText('Arjun Mondal')).toBeInTheDocument();
    });
    expect(screen.queryByText('Create Free Account')).not.toBeInTheDocument();
  });
});

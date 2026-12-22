import React, { createContext, useContext, useEffect, useState } from 'react';
import { TravelPackage } from '../types';

interface CompareContextValue {
  compareItems: Pick<TravelPackage, '_id' | 'title' | 'slug' | 'destinationName' | 'pricePerPerson' | 'images'>[];
  addToCompare: (pkg: TravelPackage) => { added: boolean; reason?: string };
  removeFromCompare: (id: string) => void;
  clearCompare: () => void;
  isInCompare: (id: string) => boolean;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);
const STORAGE_KEY = 'ww_compare_ids';

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [compareItems, setCompareItems] = useState<
    Pick<TravelPackage, '_id' | 'title' | 'slug' | 'destinationName' | 'pricePerPerson' | 'images'>[]
  >(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(compareItems));
  }, [compareItems]);

  const addToCompare = (pkg: TravelPackage) => {
    if (compareItems.some((item) => item._id === pkg._id)) {
      return { added: false, reason: 'Already in comparison list' };
    }
    if (compareItems.length >= 4) {
      return { added: false, reason: 'You can compare up to 4 packages at once' };
    }
    setCompareItems((prev) => [
      ...prev,
      {
        _id: pkg._id,
        title: pkg.title,
        slug: pkg.slug,
        destinationName: pkg.destinationName,
        pricePerPerson: pkg.pricePerPerson,
        images: pkg.images,
      },
    ]);
    return { added: true };
  };

  const removeFromCompare = (id: string) => {
    setCompareItems((prev) => prev.filter((item) => item._id !== id));
  };

  const clearCompare = () => setCompareItems([]);

  const isInCompare = (id: string) => compareItems.some((item) => item._id === id);

  return (
    <CompareContext.Provider
      value={{ compareItems, addToCompare, removeFromCompare, clearCompare, isInCompare }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}

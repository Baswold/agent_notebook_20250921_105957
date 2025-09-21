'use client';

import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface LayoutProps {
  children: ReactNode;
  className?: string;
}

export default function Layout({ children, className }: LayoutProps) {
  // Make the app a full-height flex column so the editor isn't compressed
  return (
    <div className={cn('h-screen flex flex-col bg-gray-50 dark:bg-gray-900', className)}>
      {children}
    </div>
  );
}

interface PanelProps {
  children: ReactNode;
  className?: string;
  width?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

export function Panel({ children, className, width = 'md' }: PanelProps) {
  const widthClasses = {
    sm: 'w-64',
    md: 'w-80',
    lg: 'w-96',
    xl: 'w-[28rem]',
    full: 'flex-1',
  };

  return (
    <div className={cn(
      'bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700',
      widthClasses[width],
      className
    )}>
      {children}
    </div>
  );
}

interface HeaderProps {
  children: ReactNode;
  className?: string;
}

export function Header({ children, className }: HeaderProps) {
  return (
    <header className={cn(
      'h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700',
      'flex items-center px-4',
      className
    )}>
      {children}
    </header>
  );
}

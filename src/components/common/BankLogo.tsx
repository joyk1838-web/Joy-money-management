import React from 'react';

export const CIMB_LOGO_URL = '/assets/aistudio/IMG_0967_47abcffd.jpeg';
export const TNG_LOGO_URL = '/assets/aistudio/IMG_0968_ca225d7c.jpeg';
export const CASH_WALLET_LOGO_URL = '/assets/aistudio/IMG_1064_88eea673.jpeg';
export const BDT_AC_LOGO_URL = '/assets/aistudio/IMG_0972_7381b139.jpeg';
export const TRADING_REDOTPAY_LOGO_URL = '/assets/aistudio/IMG_0970_86360c8f.jpeg';

export function getBrandLogoInfo(
  name?: string,
  institution?: string,
  currency?: string
): { url: string; alt: string; ringClass: string } | null {
  const combined = `${name || ''} ${institution || ''}`.toLowerCase();

  if (combined.includes('cimb')) {
    return {
      url: CIMB_LOGO_URL,
      alt: 'CIMB Bank',
      ringClass: 'ring-rose-500/20',
    };
  }

  if (
    combined.includes('touch n go') ||
    combined.includes("touch 'n go") ||
    combined.includes('touch ngo') ||
    combined.includes('tng')
  ) {
    return {
      url: TNG_LOGO_URL,
      alt: 'Touch n Go eWallet',
      ringClass: 'ring-blue-500/20',
    };
  }

  if (
    (combined.includes('physical cash') ||
      combined.includes('cash wallet') ||
      combined.includes('physical wallet') ||
      combined === 'cash') &&
    !combined.includes('ewallet') &&
    !combined.includes('e-wallet') &&
    !combined.includes('bkash')
  ) {
    return {
      url: CASH_WALLET_LOGO_URL,
      alt: 'Physical Cash Wallet',
      ringClass: 'ring-emerald-500/20',
    };
  }

  if (
    combined.includes('interactive brokers') ||
    combined.includes('redotpay') ||
    combined.includes('redot') ||
    combined.includes('trading')
  ) {
    return {
      url: TRADING_REDOTPAY_LOGO_URL,
      alt: 'Interactive Brokers / RedotPay Trading',
      ringClass: 'ring-rose-500/20',
    };
  }

  if (
    combined.includes('dutch-bangla') ||
    combined.includes('dutch bangla') ||
    combined.includes('dbbl') ||
    combined.includes('bdt') ||
    combined.includes('bangladesh') ||
    combined.includes('(bd)') ||
    currency === 'BDT'
  ) {
    return {
      url: BDT_AC_LOGO_URL,
      alt: 'BDT Account (Dutch-Bangla Bank)',
      ringClass: 'ring-sky-500/20',
    };
  }

  return null;
}

export function isCimbEntity(name?: string, institution?: string, currency?: string): boolean {
  return getBrandLogoInfo(name, institution, currency) !== null;
}

interface BankLogoProps {
  name?: string;
  institution?: string;
  currency?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-4 h-4 rounded',
  sm: 'w-5 h-5 rounded-md',
  md: 'w-10 h-10 rounded-2xl',
  lg: 'w-12 h-12 rounded-2xl',
};

export const BankLogo: React.FC<BankLogoProps> = ({
  name,
  institution,
  currency,
  size = 'md',
  className = '',
}) => {
  const brand = getBrandLogoInfo(name, institution, currency);
  if (!brand) {
    return null;
  }

  return (
    <img
      src={brand.url}
      alt={brand.alt}
      className={`${SIZE_MAP[size]} bg-white object-contain p-0.5 flex-shrink-0 shadow-xs ring-1 ${brand.ringClass} ${className}`}
    />
  );
};

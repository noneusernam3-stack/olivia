export function normalizePhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits;
}

export function isValidPhone(raw: string): boolean {
  return /^[6-9]\d{9}$/.test(normalizePhone(raw));
}

export function normalizeAadhaar(raw: string): string {
  return String(raw || '').replace(/\D/g, '');
}

export function isValidAadhaar(raw: string): boolean {
  return /^\d{12}$/.test(normalizeAadhaar(raw));
}

export function isValidPan(raw: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(String(raw || '').trim().toUpperCase());
}

export function isValidIfsc(raw: string): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(String(raw || '').trim().toUpperCase());
}

export function isValidAccountNumber(raw: string): boolean {
  return /^\d{9,18}$/.test(String(raw || '').replace(/\s/g, ''));
}

export function isValidImageDataUrl(raw?: string): boolean {
  return typeof raw === 'string' && raw.startsWith('data:image/') && raw.length > 200;
}

export function getClientInfo(req: Request): { ipAddress: string; userAgent: string } {
  const forwarded = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  const ipAddress =
    (forwarded ? forwarded.split(',')[0].trim() : '') ||
    realIp ||
    '127.0.0.1';
  const userAgent = req.headers.get('user-agent') || 'Unknown Device';
  return { ipAddress, userAgent };
}

import * as dns from 'dns';

export interface EmailValidationResult {
  isValid: boolean;
  sanitizedEmail: string;
  originalEmail: string;
  wasCorrected: boolean;
  correctionReason?: string;
  domain?: string;
  reason?: string;
  status: 'VALID' | 'INVALID_FORMAT' | 'DISPOSABLE' | 'NO_MX_RECORDS' | 'FAKE_PLACEHOLDER' | 'BOUNCED';
}

export interface BounceParseResult {
  isBounce: boolean;
  bouncedEmail?: string;
  bounceType: 'HARD_BOUNCE' | 'SOFT_BOUNCE_TEMPORARY' | 'UNKNOWN';
  bounceReason?: string;
  smtpCode?: string;
}

export class EmailValidatorService {
  // Common typo corrections for domains
  private static readonly DOMAIN_TYPO_MAP: Record<string, string> = {
    'gmai.com': 'gmail.com',
    'gamil.com': 'gmail.com',
    'gmial.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'gmaik.com': 'gmail.com',
    'gmai.co': 'gmail.com',
    'gmail.con': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.cpm': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'yaho.co.in': 'yahoo.co.in',
    'yahoo.con': 'yahoo.com',
    'redifmail.com': 'rediffmail.com',
    'redifffmail.com': 'rediffmail.com',
    'rediff.com': 'rediffmail.com',
    'hotmial.com': 'hotmail.com',
    'outlok.com': 'outlook.com'
  };

  // Known major mail service providers (guaranteed valid MX, skips redundant network DNS queries)
  private static readonly KNOWN_VALID_DOMAINS = new Set<string>([
    'gmail.com',
    'googlemail.com',
    'yahoo.com',
    'yahoo.co.in',
    'rediffmail.com',
    'outlook.com',
    'hotmail.com',
    'live.com',
    'icloud.com',
    'me.com',
    'mac.com',
    'aguatech.in',
    'zoho.com',
    'zoho.in',
    'protonmail.com',
    'proton.me',
    'aol.com'
  ]);

  // Disposable / temporary throwaway email domains
  private static readonly DISPOSABLE_DOMAINS = new Set<string>([
    'mailinator.com',
    '10minutemail.com',
    'tempmail.com',
    'temp-mail.org',
    'guerrillamail.com',
    'throwawaymail.com',
    'sharklasers.com',
    'yopmail.com',
    'dispostable.com',
    'trashmail.com',
    'getairmail.com',
    'mytempemail.com'
  ]);

  // In-memory cache for DNS MX lookups: domain -> { valid, timestamp }
  private static mxCache = new Map<string, { valid: boolean; reason?: string; timestamp: number }>();
  private static readonly MX_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

  /**
   * Cleans up leading/trailing quotes, spaces, angle brackets, and fixes common domain typos
   */
  public static sanitizeEmail(rawEmail: string): { sanitized: string; wasCorrected: boolean; correctionReason?: string } {
    if (!rawEmail) return { sanitized: '', wasCorrected: false };

    let cleaned = rawEmail.trim().toLowerCase();

    // Remove quotes and angle brackets: "John" <john@example.com> -> john@example.com
    const angleMatch = cleaned.match(/<([^>]+)>/);
    if (angleMatch) {
      cleaned = angleMatch[1].trim();
    }
    cleaned = cleaned.replace(/^["']|["']$/g, '').trim();

    // Replace commas with dots if in domain part
    if (cleaned.includes(',')) {
      cleaned = cleaned.replace(/,([a-z0-9-]+)$/i, '.$1');
    }

    const parts = cleaned.split('@');
    if (parts.length !== 2) {
      return { sanitized: cleaned, wasCorrected: false };
    }

    let [localPart, domain] = parts;
    localPart = localPart.trim();
    domain = domain.trim();

    // Check domain typo map
    let wasCorrected = false;
    let correctionReason: string | undefined;

    // Check exact domain typos
    if (this.DOMAIN_TYPO_MAP[domain]) {
      const fixedDomain = this.DOMAIN_TYPO_MAP[domain];
      correctionReason = `Domain typo auto-corrected from '@${domain}' to '@${fixedDomain}'`;
      domain = fixedDomain;
      wasCorrected = true;
    } else if (domain.endsWith('.con')) {
      domain = domain.replace(/\.con$/, '.com');
      correctionReason = `TLD auto-corrected from '.con' to '.com'`;
      wasCorrected = true;
    } else if (domain.endsWith('.cpm')) {
      domain = domain.replace(/\.cpm$/, '.com');
      correctionReason = `TLD auto-corrected from '.cpm' to '.com'`;
      wasCorrected = true;
    }

    const sanitized = `${localPart}@${domain}`;
    return { sanitized, wasCorrected, correctionReason };
  }

  /**
   * Fast format and syntax check (RFC 5322 subset)
   */
  public static validateFormat(email: string): { valid: boolean; reason?: string } {
    if (!email || typeof email !== 'string') {
      return { valid: false, reason: 'Empty email address' };
    }

    // Must have exactly one @
    const atParts = email.split('@');
    if (atParts.length !== 2) {
      return { valid: false, reason: 'Invalid email syntax: must contain exactly one @ symbol' };
    }

    const [local, domain] = atParts;
    if (!local || local.length > 64) {
      return { valid: false, reason: 'Invalid local part (before @)' };
    }
    if (!domain || domain.length > 255) {
      return { valid: false, reason: 'Invalid domain part (after @)' };
    }

    // Domain must have at least one dot and valid TLD (minimum 2 chars)
    if (!domain.includes('.') || domain.startsWith('.') || domain.endsWith('.')) {
      return { valid: false, reason: 'Invalid domain structure: missing dot or invalid boundary' };
    }

    const tld = domain.split('.').pop() || '';
    if (tld.length < 2 || !/^[a-zA-Z]+$/.test(tld)) {
      return { valid: false, reason: `Invalid domain top-level extension (.${tld})` };
    }

    // Regex check
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    if (!emailRegex.test(email)) {
      return { valid: false, reason: 'Invalid characters or formatting in email address' };
    }

    // Reject fake / placeholder patterns
    const dummyLocals = ['test', 'noemail', 'noreply', 'none', 'na', 'null', 'dummy', 'buyer', 'fake', 'sample'];
    if (dummyLocals.includes(local.toLowerCase())) {
      const dummyDomains = ['test.com', 'example.com', 'none.com', 'domain.com', 'sample.com', 'indiamart.com'];
      if (dummyDomains.includes(domain.toLowerCase())) {
        return { valid: false, reason: 'Placeholder dummy email (e.g. test@test.com / buyer@indiamart.com)' };
      }
    }

    return { valid: true };
  }

  /**
   * Real-time DNS MX record resolution to guarantee the domain actually has an active mail server
   */
  public static async checkDomainMx(domain: string): Promise<{ valid: boolean; reason?: string }> {
    const cleanDomain = domain.toLowerCase().trim();

    // 1. Fast-path: Known major providers
    if (this.KNOWN_VALID_DOMAINS.has(cleanDomain)) {
      return { valid: true };
    }

    // 2. Reject disposable burner domains
    if (this.DISPOSABLE_DOMAINS.has(cleanDomain)) {
      return { valid: false, reason: `Disposable burner email domain (${cleanDomain}) rejected` };
    }

    // 3. Check memory cache
    const cached = this.mxCache.get(cleanDomain);
    if (cached && (Date.now() - cached.timestamp) < this.MX_CACHE_TTL_MS) {
      return { valid: cached.valid, reason: cached.reason };
    }

    // 4. Perform DNS MX query with timeout
    try {
      const mxRecords = await Promise.race([
        dns.promises.resolveMx(cleanDomain),
        new Promise<dns.MxRecord[]>((_, reject) =>
          setTimeout(() => reject(new Error('DNS_TIMEOUT')), 3000)
        )
      ]);

      if (mxRecords && mxRecords.length > 0) {
        this.mxCache.set(cleanDomain, { valid: true, timestamp: Date.now() });
        return { valid: true };
      }
    } catch (mxErr: any) {
      // If MX query fails with ENOTFOUND or ENODATA, check fallback A record
      if (mxErr.code === 'ENOTFOUND' || mxErr.code === 'ENODATA' || mxErr.code === 'SERVFAIL') {
        try {
          const aRecords = await Promise.race([
            dns.promises.resolve4(cleanDomain),
            new Promise<string[]>((_, reject) =>
              setTimeout(() => reject(new Error('DNS_TIMEOUT')), 2000)
            )
          ]);

          if (aRecords && aRecords.length > 0) {
            this.mxCache.set(cleanDomain, { valid: true, timestamp: Date.now() });
            return { valid: true };
          }
        } catch {
          // Domain does not exist or has no A/MX records
          const reason = `Domain '@${cleanDomain}' has no active mail server (MX records missing in DNS)`;
          this.mxCache.set(cleanDomain, { valid: false, reason, timestamp: Date.now() });
          return { valid: false, reason };
        }
      }

      if (mxErr.message === 'DNS_TIMEOUT') {
        // If DNS timed out, fail-open gracefully so network hiccups don't block valid leads
        return { valid: true };
      }
    }

    return { valid: true };
  }

  /**
   * Complete Pre-Flight Validation pipeline:
   * 1. Sanitizes & auto-fixes domain typos
   * 2. Validates RFC syntax & rejects placeholders
   * 3. Verifies DNS MX mail servers exist
   */
  public static async validateEmail(rawEmail: string): Promise<EmailValidationResult> {
    const { sanitized, wasCorrected, correctionReason } = this.sanitizeEmail(rawEmail);

    const formatCheck = this.validateFormat(sanitized);
    if (!formatCheck.valid) {
      return {
        isValid: false,
        sanitizedEmail: sanitized,
        originalEmail: rawEmail,
        wasCorrected,
        correctionReason,
        reason: formatCheck.reason,
        status: formatCheck.reason?.includes('Placeholder') ? 'FAKE_PLACEHOLDER' : 'INVALID_FORMAT'
      };
    }

    const domain = sanitized.split('@')[1];

    if (this.DISPOSABLE_DOMAINS.has(domain)) {
      return {
        isValid: false,
        sanitizedEmail: sanitized,
        originalEmail: rawEmail,
        wasCorrected,
        correctionReason,
        domain,
        reason: `Temporary disposable email domain detected (@${domain})`,
        status: 'DISPOSABLE'
      };
    }

    const mxCheck = await this.checkDomainMx(domain);
    if (!mxCheck.valid) {
      return {
        isValid: false,
        sanitizedEmail: sanitized,
        originalEmail: rawEmail,
        wasCorrected,
        correctionReason,
        domain,
        reason: mxCheck.reason,
        status: 'NO_MX_RECORDS'
      };
    }

    return {
      isValid: true,
      sanitizedEmail: sanitized,
      originalEmail: rawEmail,
      wasCorrected,
      correctionReason,
      domain,
      status: 'VALID'
    };
  }

  /**
   * Inbound Bounce Catcher:
   * Inspects incoming mail delivery notifications (from mailer-daemon / postmaster),
   * parses the bounced recipient email and classifies whether it is a hard or temporary bounce.
   */
  public static parseBounceNotice(body: string, subject: string, fromHeader?: string): BounceParseResult {
    const subLower = (subject || '').toLowerCase();
    const fromLower = (fromHeader || '').toLowerCase();
    const bodyLower = (body || '').toLowerCase();

    const isBounceSender =
      fromLower.includes('mailer-daemon') ||
      fromLower.includes('postmaster') ||
      fromLower.includes('mail-delivery') ||
      fromLower.includes('mail delivery system') ||
      fromLower.includes('mail delivery subsystem') ||
      fromLower.includes('noreply@google.com') ||
      fromLower.includes('trendmicro') ||
      fromLower.includes('outlook.com') ||
      fromLower.includes('protection.outlook.com');

    const isBounceSubject =
      subLower.includes('delivery incomplete') ||
      subLower.includes('delivery status notification') ||
      subLower.includes('mail delivery failed') ||
      subLower.includes('undelivered mail returned') ||
      subLower.includes('failure notice') ||
      subLower.includes('address not found') ||
      subLower.includes('message not delivered');

    const isBounceBody =
      bodyLower.includes('there was a temporary problem delivering your message') ||
      bodyLower.includes("wasn't delivered to") ||
      bodyLower.includes("couldn't be delivered to") ||
      bodyLower.includes('could not be delivered to') ||
      bodyLower.includes('permanent failure') ||
      bodyLower.includes('user unknown') ||
      bodyLower.includes('recipient address rejected') ||
      bodyLower.includes('recipient inbox full') ||
      bodyLower.includes("address couldn't be found") ||
      bodyLower.includes('address not found') ||
      bodyLower.includes('mailbox is full') ||
      bodyLower.includes('quota exceeded');

    if (!isBounceSender && !isBounceSubject && !isBounceBody) {
      return { isBounce: false, bounceType: 'UNKNOWN' };
    }

    // Extract the bounced recipient address
    let bouncedEmail: string | undefined;

    // Pattern 1: "problem delivering your message to satyarambvc@gmail.com"
    const p1 = body.match(/delivering your message to\s+([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
    if (p1 && p1[1]) bouncedEmail = p1[1].trim();

    // Pattern 2: "wasn't delivered to xxx@gmail.com" OR "couldn't be delivered to xxx@gmail.com"
    if (!bouncedEmail) {
      const p2 = body.match(/(?:wasn't|was not|couldn't|could not)\s+(?:be\s+)?delivered\s+to\s+([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
      if (p2 && p2[1]) bouncedEmail = p2[1].trim();
    }

    // Pattern 3: TrendMicro / Postfix / Exchange format: "<xxx@domain.com>: host" or "<xxx@domain.com>:"
    if (!bouncedEmail) {
      const pBracket = body.match(/<([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})>:\s*(?:host|[0-9]{3}|said:|\n)/i);
      if (pBracket && pBracket[1]) bouncedEmail = pBracket[1].trim();
    }

    // Pattern 4: "Final-Recipient: rfc822; xxx@domain.com"
    if (!bouncedEmail) {
      const p3 = body.match(/Final-Recipient:\s*(?:rfc822;\s*)?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
      if (p3 && p3[1]) bouncedEmail = p3[1].trim();
    }

    // Pattern 5: "Original-Recipient: rfc822; xxx@domain.com"
    if (!bouncedEmail) {
      const p4 = body.match(/Original-Recipient:\s*(?:rfc822;\s*)?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
      if (p4 && p4[1]) bouncedEmail = p4[1].trim();
    }

    // Pattern 6: Scan all angle-bracketed emails, filtering out internal / vendor addresses
    if (!bouncedEmail) {
      const pAngle = body.match(/<([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})>/g);
      if (pAngle) {
        for (const item of pAngle) {
          const email = item.replace(/[<>]/g, '').trim();
          if (
            !email.includes('@aguatech.in') &&
            !email.includes('trendmicro.com') &&
            !email.includes('google.com') &&
            !email.includes('googlemail.com') &&
            !email.includes('postmaster') &&
            !email.includes('mailer-daemon') &&
            !email.includes('outlook.com')
          ) {
            bouncedEmail = email;
            break;
          }
        }
      }
    }

    // Pattern 7: "failed permanent... to xxx@domain.com"
    if (!bouncedEmail) {
      const p5 = body.match(/(?:failed|undeliverable|error).*?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/is);
      if (p5 && p5[1]) {
        const candidate = p5[1].trim();
        // Ignore internal Aguatech/Google addresses
        if (!candidate.includes('@aguatech.in') && !candidate.includes('googlemail.com') && !candidate.includes('mailer-daemon') && !candidate.includes('trendmicro')) {
          bouncedEmail = candidate;
        }
      }
    }

    // Clean up trailing punctuation
    if (bouncedEmail) {
      bouncedEmail = bouncedEmail.replace(/[.,;>)]+$/, '').toLowerCase().trim();
    }

    // Determine bounce type
    let bounceType: 'HARD_BOUNCE' | 'SOFT_BOUNCE_TEMPORARY' | 'UNKNOWN' = 'UNKNOWN';
    let bounceReason = 'Delivery failure';

    if (
      bodyLower.includes('temporary problem') ||
      bodyLower.includes('retry for') ||
      bodyLower.includes('recipient inbox full') ||
      bodyLower.includes('mailbox is full') ||
      bodyLower.includes('quota exceeded') ||
      bodyLower.includes('4.2.2')
    ) {
      bounceType = 'SOFT_BOUNCE_TEMPORARY';
      bounceReason = 'Recipient inbox full (mailbox over quota or temporarily unable to receive mail)';
    } else if (
      bodyLower.includes("couldn't be found") ||
      bodyLower.includes('address not found') ||
      bodyLower.includes('user unknown') ||
      bodyLower.includes('550') ||
      bodyLower.includes('5.1.1') ||
      bodyLower.includes('5.4.1') ||
      bodyLower.includes('access denied') ||
      bodyLower.includes('recipient address rejected') ||
      bodyLower.includes('does not exist')
    ) {
      bounceType = 'HARD_BOUNCE';
      bounceReason = 'Hard bounce: Address not found / does not exist on remote mail server (550 / 5.4.1)';
    } else {
      bounceType = 'HARD_BOUNCE';
      bounceReason = 'Permanent delivery failure returned by remote mail server';
    }

    return {
      isBounce: true,
      bouncedEmail,
      bounceType,
      bounceReason
    };
  }
}


import { prisma } from '../db';

export interface EmailThreadState {
  rootSubject?: string;
  rootMessageId?: string;
  lastMessageId?: string;
  references: string[];
  detachedFromLead?: boolean;
  updatedAt?: string;
}

export interface ResolvedThreadHeaders {
  hasExistingThread: boolean;
  rootSubject?: string;
  replySubject?: string;
  inReplyTo?: string;
  referencesHeader?: string;
  references: string[];
  threadState: EmailThreadState;
}

const MAX_REFERENCES = 30;

export class EmailThreadService {
  public static parseJsonObject(raw?: string | null): Record<string, any> {
    if (!raw || typeof raw !== 'string') return {};
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  /**
   * Normalize a real RFC 5322 Message-ID (<id@domain>).
   * Rejects synthetic placeholder IDs (sim-*, safe-sim-*, queued-*, imap-uid-*).
   */
  public static normalizeMessageId(raw?: string | null): string | undefined {
    if (!raw || typeof raw !== 'string') return undefined;
    let trimmed = raw.trim();
    if (!trimmed) return undefined;

    // Extract first <...> token if wrapped in extra text
    const bracketMatch = trimmed.match(/<([^<>\s]+@[^<>\s]+)>/);
    if (bracketMatch) {
      trimmed = `<${bracketMatch[1]}>`;
    } else {
      trimmed = trimmed.replace(/^<|>$/g, '').trim();
      if (!trimmed || !trimmed.includes('@') || /\s/.test(trimmed)) {
        return undefined;
      }
      trimmed = `<${trimmed}>`;
    }

    const lower = trimmed.toLowerCase();
    if (
      lower.startsWith('<sim-') ||
      lower.startsWith('<safe-sim-') ||
      lower.startsWith('<queued-') ||
      lower.startsWith('<imap-uid-')
    ) {
      return undefined;
    }
    return trimmed;
  }

  public static stripSubjectPrefixes(subject?: string | null): string {
    if (!subject || typeof subject !== 'string') return '';
    return subject.replace(/^(?:\s*(?:re|fwd|fw)\s*:\s*)+/i, '').trim();
  }

  public static formatReplySubject(subject?: string | null, fallback?: string): string {
    const clean = this.stripSubjectPrefixes(subject);
    if (clean) return `Re: ${clean}`;
    return fallback || '';
  }

  /**
   * Append a new Message-ID to a references list while preserving chronological order and capping length.
   */
  public static appendReference(list: string[] | undefined, rawId?: string | null): string[] {
    const cleanList: string[] = [];
    const seen = new Set<string>();

    for (const item of list || []) {
      const norm = this.normalizeMessageId(item);
      if (norm && !seen.has(norm.toLowerCase())) {
        seen.add(norm.toLowerCase());
        cleanList.push(norm);
      }
    }

    const added = this.normalizeMessageId(rawId);
    if (added && !seen.has(added.toLowerCase())) {
      cleanList.push(added);
    }

    if (cleanList.length <= MAX_REFERENCES) {
      return cleanList;
    }

    // Keep the root message ID first plus the most recent (MAX_REFERENCES - 1) IDs
    return [cleanList[0], ...cleanList.slice(-(MAX_REFERENCES - 1))];
  }

  /**
   * Parse space-separated References header into normalized Message-IDs.
   */
  public static parseReferencesHeader(header?: string | null): string[] {
    if (!header || typeof header !== 'string') return [];
    const tokens = header.match(/<[^<>\s]+@[^<>\s]+>/g) || header.split(/\s+/);
    let list: string[] = [];
    for (const tok of tokens) {
      list = this.appendReference(list, tok);
    }
    return list;
  }

  /**
   * Merge two thread states cleanly, preserving rootSubject/rootMessageId unless reset is requested.
   */
  public static mergeThreadState(
    base: Partial<EmailThreadState> | null | undefined,
    update: {
      subject?: string | null;
      messageId?: string | null;
      references?: string[] | string | null;
      replaceRootSubject?: boolean;
    }
  ): EmailThreadState {
    let refs = this.appendReference(base?.references, undefined);

    if (Array.isArray(update.references)) {
      for (const r of update.references) {
        refs = this.appendReference(refs, r);
      }
    } else if (typeof update.references === 'string') {
      for (const r of this.parseReferencesHeader(update.references)) {
        refs = this.appendReference(refs, r);
      }
    }

    const nextMsgId = this.normalizeMessageId(update.messageId);
    if (nextMsgId) {
      refs = this.appendReference(refs, nextMsgId);
    }

    const baseRootSubj = this.stripSubjectPrefixes(base?.rootSubject);
    const incomingSubj = this.stripSubjectPrefixes(update.subject);
    const rootSubject = update.replaceRootSubject
      ? (incomingSubj || baseRootSubj || undefined)
      : (baseRootSubj || incomingSubj || undefined);

    const rootMessageId = this.normalizeMessageId(base?.rootMessageId) || refs[0] || nextMsgId;
    const lastMessageId = nextMsgId || this.normalizeMessageId(base?.lastMessageId) || refs[refs.length - 1];

    return {
      rootSubject,
      rootMessageId,
      lastMessageId,
      references: refs,
      updatedAt: new Date().toISOString()
    };
  }

  /**
   * Extract thread state from Lead.buyerDetailsJson (handles modern emailThread + legacy fields).
   */
  public static extractFromLead(lead?: {
    source?: string | null;
    buyerDetailsJson?: string | null;
  } | null): EmailThreadState {
    const meta = this.parseJsonObject(lead?.buyerDetailsJson);
    let state: EmailThreadState = { references: [] };

    if (meta.emailThread && typeof meta.emailThread === 'object') {
      state = this.mergeThreadState(state, {
        subject: meta.emailThread.rootSubject,
        messageId: meta.emailThread.lastMessageId || meta.emailThread.rootMessageId,
        references: meta.emailThread.references
      });
      const detachedFromLead = typeof meta.emailThread.detachedFromLead === 'boolean'
        ? meta.emailThread.detachedFromLead
        : undefined;
      if (meta.emailThread.rootMessageId) {
        state.rootMessageId = this.normalizeMessageId(meta.emailThread.rootMessageId) || state.rootMessageId;
      }
      if (meta.emailThread.updatedAt) {
        state.updatedAt = meta.emailThread.updatedAt;
      }
      if (detachedFromLead !== undefined) state.detachedFromLead = detachedFromLead;
    }

    // For direct customer emails / website RFQs, the inbound messageId & subject are directly customer-facing.
    const src = (lead?.source || '').toUpperCase();
    const isMarketplaceAlert = src === 'INDIAMART' || src === 'TRADEINDIA';
    if (!state.rootSubject && !isMarketplaceAlert && (meta.originalSubject || meta.subject)) {
      state = this.mergeThreadState(state, {
        subject: meta.originalSubject || meta.subject,
        messageId: meta.messageId
      });
    } else if (meta.lastSentMessageId || meta.lastSentSubject) {
      state = this.mergeThreadState(state, {
        subject: meta.lastSentSubject,
        messageId: meta.lastSentMessageId
      });
    }

    return state;
  }

  /**
   * Extract thread state from Quotation.specificationsNotes (handles modern emailThread + legacy dispatch fields).
   */
  public static extractFromQuotation(quote?: {
    specificationsNotes?: string | null;
  } | null): EmailThreadState {
    const specs = this.parseJsonObject(quote?.specificationsNotes);
    let state: EmailThreadState = { references: [] };

    if (specs.emailThread && typeof specs.emailThread === 'object') {
      state = this.mergeThreadState(state, {
        subject: specs.emailThread.rootSubject,
        messageId: specs.emailThread.lastMessageId || specs.emailThread.rootMessageId,
        references: specs.emailThread.references
      });
      const detachedFromLead = typeof specs.emailThread.detachedFromLead === 'boolean'
        ? specs.emailThread.detachedFromLead
        : undefined;
      if (specs.emailThread.rootMessageId) {
        state.rootMessageId = this.normalizeMessageId(specs.emailThread.rootMessageId) || state.rootMessageId;
      }
      if (specs.emailThread.updatedAt) {
        state.updatedAt = specs.emailThread.updatedAt;
      }
      if (detachedFromLead !== undefined) state.detachedFromLead = detachedFromLead;
    }

    // Backfill from verifiedInGmail, dispatchHistory, lastDispatch, replyHistory
    if (specs.verifiedInGmail) {
      state = this.mergeThreadState(state, {
        subject: specs.verifiedInGmail.subject,
        messageId: specs.verifiedInGmail.messageId
      });
    }

    if (Array.isArray(specs.dispatchHistory)) {
      // dispatchHistory is newest-first; iterate oldest-first to keep chronological order
      for (const d of [...specs.dispatchHistory].reverse()) {
        if (d) {
          state = this.mergeThreadState(state, {
            subject: d.subject,
            messageId: d.googleMessageId || d.messageId
          });
        }
      }
    }

    if (specs.lastDispatch) {
      state = this.mergeThreadState(state, {
        subject: specs.lastDispatch.subject,
        messageId: specs.lastDispatch.googleMessageId || specs.lastDispatch.messageId
      });
    }

    if (Array.isArray(specs.replyHistory)) {
      for (const r of [...specs.replyHistory].reverse()) {
        if (r) {
          state = this.mergeThreadState(state, {
            subject: r.subject,
            messageId: r.messageId || r.inReplyTo
          });
        }
      }
    }

    return state;
  }

  /**
   * Resolve combined thread headers for a Quotation (inheriting from its Lead if quote hasn't started its own thread yet).
   */
  public static resolveQuotationThread(
    quote?: { specificationsNotes?: string | null } | null,
    lead?: { source?: string | null; buyerDetailsJson?: string | null } | null,
    explicitInReplyTo?: string | null
  ): ResolvedThreadHeaders {
    const quoteState = this.extractFromQuotation(quote);
    const leadState = quoteState.detachedFromLead
      ? { references: [] as string[] }
      : this.extractFromLead(lead);

    // Determine chronological order so the most recently updated side supplies lastMessageId
    const leadTs = leadState.updatedAt ? Date.parse(leadState.updatedAt) || 0 : 0;
    const quoteTs = quoteState.updatedAt ? Date.parse(quoteState.updatedAt) || 0 : 0;
    const first = leadTs > quoteTs ? quoteState : leadState;
    const second = leadTs > quoteTs ? leadState : quoteState;

    let combined: EmailThreadState = { references: [] };
    if (first.rootSubject || first.references.length > 0 || first.lastMessageId) {
      combined = this.mergeThreadState(combined, {
        subject: first.rootSubject,
        messageId: first.lastMessageId,
        references: first.references
      });
    }
    if (second.rootSubject || second.references.length > 0 || second.lastMessageId) {
      combined = this.mergeThreadState(combined, {
        subject: second.rootSubject,
        messageId: second.lastMessageId,
        references: second.references
      });
    }

    // Preserve the earliest cycle root subject (lead inquiry/intro subject takes priority over quote-specific rewrite)
    const canonicalRootSubject = leadState.rootSubject || quoteState.rootSubject;
    if (canonicalRootSubject) {
      combined.rootSubject = canonicalRootSubject;
    }

    const explicitId = this.normalizeMessageId(explicitInReplyTo);
    if (explicitId) {
      combined = this.mergeThreadState(combined, { messageId: explicitId });
    }

    const inReplyTo = explicitId || combined.lastMessageId || combined.references[combined.references.length - 1];
    const references = combined.references.length > 0
      ? combined.references
      : (inReplyTo ? [inReplyTo] : []);

    const hasExistingThread = Boolean(combined.rootSubject || inReplyTo || references.length > 0);
    return {
      hasExistingThread,
      rootSubject: combined.rootSubject,
      replySubject: combined.rootSubject ? this.formatReplySubject(combined.rootSubject) : undefined,
      inReplyTo,
      referencesHeader: references.length > 0 ? references.join(' ') : undefined,
      references,
      threadState: combined
    };
  }

  /**
   * Persist a sent or inbound Message-ID + Subject into Quotation and/or Lead thread chain.
   */
  public static async recordMessageInThread(params: {
    leadId?: string | null;
    quotationId?: string | null;
    messageId?: string | null;
    subject?: string | null;
    references?: string[] | string | null;
    resetThread?: boolean;
    direction?: 'OUTBOUND' | 'INBOUND';
  }): Promise<EmailThreadState | null> {
    const normMsgId = this.normalizeMessageId(params.messageId);
    const cleanSubj = this.stripSubjectPrefixes(params.subject);
    if (!normMsgId && !cleanSubj && !params.resetThread) {
      return null;
    }

    let finalState: EmailThreadState | null = null;

    // 1. Update Quotation first (if quotationId given)
    if (params.quotationId) {
      try {
        const quote = await prisma.quotation.findUnique({
          where: { id: params.quotationId },
          select: { id: true, leadId: true, specificationsNotes: true }
        });
        if (quote) {
          const specs = this.parseJsonObject(quote.specificationsNotes);
          const current = params.resetThread
            ? { references: [] }
            : this.extractFromQuotation(quote);

          const updatedThread = this.mergeThreadState(current, {
            subject: params.subject,
            messageId: normMsgId,
            references: params.references,
            replaceRootSubject: params.resetThread
          });
          if (params.resetThread) {
            updatedThread.detachedFromLead = true;
          } else if (current.detachedFromLead) {
            updatedThread.detachedFromLead = true;
          }

          specs.emailThread = updatedThread;
          if (specs.lastDispatch && typeof specs.lastDispatch === 'object' && params.direction !== 'INBOUND') {
            if (normMsgId) specs.lastDispatch.googleMessageId = normMsgId;
            if (params.subject) specs.lastDispatch.subject = params.subject;
          }

          await prisma.quotation.update({
            where: { id: quote.id },
            data: { specificationsNotes: JSON.stringify(specs) }
          });

          finalState = updatedThread;
          if (!params.leadId && quote.leadId) {
            params.leadId = quote.leadId;
          }
        }
      } catch (qErr: any) {
        console.warn('⚠️ EmailThreadService quotation update notice:', qErr.message);
      }
    }

    // 2. Update Lead (if leadId given or resolved)
    if (params.leadId) {
      try {
        const lead = await prisma.lead.findUnique({
          where: { id: params.leadId },
          select: { id: true, source: true, buyerDetailsJson: true }
        });
        if (lead) {
          const meta = this.parseJsonObject(lead.buyerDetailsJson);
          const current = params.resetThread
            ? { references: [] }
            : this.extractFromLead(lead);

          const updatedThread = this.mergeThreadState(current, {
            subject: finalState?.rootSubject || params.subject,
            messageId: normMsgId,
            references: finalState?.references || params.references,
            replaceRootSubject: params.resetThread
          });

          meta.emailThread = updatedThread;
          if (params.direction !== 'INBOUND') {
            if (normMsgId) meta.lastSentMessageId = normMsgId;
            if (params.subject) meta.lastSentSubject = params.subject;
          }

          await prisma.lead.update({
            where: { id: lead.id },
            data: { buyerDetailsJson: JSON.stringify(meta) }
          });

          if (!finalState) {
            finalState = updatedThread;
          }
        }
      } catch (lErr: any) {
        console.warn('⚠️ EmailThreadService lead update notice:', lErr.message);
      }
    }

    return finalState;
  }
}

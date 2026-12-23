import assert from 'node:assert';
import { MailerSend, EmailParams, Sender, Recipient, MailerSendConfig, Attachment } from 'mailersend';
import { parseEmailList } from './utils/parseEmail';

type TProviderOptions = MailerSendConfig;

/** One address, a comma-separated list, or an array of addresses */
type TAddress = string | string[];

type TSendOptions = {
  from?: string;
  to: TAddress;
  cc?: TAddress;
  bcc?: TAddress;
  replyTo?: TAddress;
  subject: string;
  text: string;
  html: string;
  attachments?: {
    content: string,
    filename: string,
    disposition?: "inline" | "attachment",
    id?: string
  }[];
  [key: string]: unknown;
};

type TSettings = {
  defaultFrom?: string;
  defaultReplyTo?: TAddress;
};

type TError = {
  body?: {
    message?: string;
  };
  statusCode?: number;
  message?: string;
};

const toRecipients = (value?: TAddress) =>
  parseEmailList(value).map((parsed) => new Recipient(parsed.email, parsed.name));

const main = {
  provider: 'strapi-provider-mailersend',
  name: 'MailerSend Provider',
  init(providerOptions: TProviderOptions, settings: TSettings = {}) {
    // Assert the providerOptions are valid
    assert(providerOptions.apiKey, 'Mailersend API key is required');

    // Initialize the provider
    const mailerSend = new MailerSend({
      apiKey: providerOptions.apiKey,
    });

    return {
      async send(options: TSendOptions) {
        const [parsedFrom] = parseEmailList(options.from ?? settings.defaultFrom);
        if (!parsedFrom) {
          throw new Error('Mailersend error: no sender. Set `from` or `settings.defaultFrom`.');
        }

        const to = toRecipients(options.to);
        if (to.length === 0) {
          throw new Error('Mailersend error: no recipient. Set `to`.');
        }

        const emailParams = new EmailParams()
          .setFrom(new Sender(parsedFrom.email, parsedFrom.name))
          .setTo(to)
          .setSubject(options.subject)
          .setHtml(options.html || options.text)
          .setText(options.text || options.html);

        const cc = toRecipients(options.cc);
        if (cc.length > 0) emailParams.setCc(cc);

        const bcc = toRecipients(options.bcc);
        if (bcc.length > 0) emailParams.setBcc(bcc);

        // MailerSend accepts a single reply-to address, so the first one is used
        const [replyTo] = toRecipients(options.replyTo ?? settings.defaultReplyTo);
        if (replyTo) emailParams.setReplyTo(replyTo);

        const attachments =
          options.attachments?.map(
            (attachment) =>
              new Attachment(
                attachment.content,
                attachment.filename,
                attachment.disposition ?? 'attachment',
                attachment.id
              )
          ) ?? [];
        if (attachments.length > 0) emailParams.setAttachments(attachments);

        try {
          const response = await mailerSend.email.send(emailParams);
          return response;
        } catch (error) {
          // API errors carry the response body; network errors are thrown as-is
          const err = error as TError;
          const message =
            err?.body?.message ??
            err?.message ??
            (err?.statusCode ? `request failed with status ${err.statusCode}` : String(error));
          throw new Error('Mailersend error: ' + message);
        }
      },
    };
  },
};

export default main;

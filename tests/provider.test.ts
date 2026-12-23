import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Attachment, EmailParams, Recipient, Sender } from 'mailersend';
import provider from '../src/index';

const { sendMock, MailerSendMock } = vi.hoisted(() => {
  const sendMock = vi.fn();
  const MailerSendMock = vi.fn(function (this: { email: { send: typeof sendMock } }) {
    this.email = { send: sendMock };
  });
  return { sendMock, MailerSendMock };
});

// Only the API client is replaced; the SDK's data classes stay real
vi.mock('mailersend', async (importOriginal) => {
  const actual = await importOriginal<typeof import('mailersend')>();
  return { ...actual, MailerSend: MailerSendMock };
});

type SendOptions = Parameters<ReturnType<typeof provider.init>['send']>[0];

const baseOptions: SendOptions = {
  from: 'Sender <sender@example.com>',
  to: 'jane@example.com',
  subject: 'Hello',
  text: 'Hello text',
  html: '<p>Hello html</p>',
};

const sentParams = (): EmailParams => {
  expect(sendMock).toHaveBeenCalledTimes(1);
  return sendMock.mock.calls[0][0] as EmailParams;
};

beforeEach(() => {
  sendMock.mockReset();
  MailerSendMock.mockClear();
  sendMock.mockResolvedValue({ statusCode: 202, body: '', headers: {} });
});

describe('provider metadata', () => {
  it('exposes the provider name', () => {
    expect(provider.provider).toBe('strapi-provider-mailersend');
    expect(provider.name).toBe('MailerSend Provider');
  });
});

describe('init', () => {
  it('requires an API key', () => {
    expect(() => provider.init({ apiKey: '' })).toThrow('Mailersend API key is required');
    expect(() => provider.init({} as { apiKey: string })).toThrow('Mailersend API key is required');
    expect(MailerSendMock).not.toHaveBeenCalled();
  });

  it('creates the client with only the API key', () => {
    provider.init({ apiKey: 'key-123', baseUrl: 'https://ignored.example.com' } as {
      apiKey: string;
    });
    expect(MailerSendMock).toHaveBeenCalledTimes(1);
    expect(MailerSendMock).toHaveBeenCalledWith({ apiKey: 'key-123' });
  });

  it('works without settings', async () => {
    const { send } = provider.init({ apiKey: 'key' });
    await send(baseOptions);
    expect(sendMock).toHaveBeenCalledTimes(1);
  });
});

describe('send', () => {
  it('maps from, to, subject, text and html', async () => {
    const { send } = provider.init({ apiKey: 'key' });
    await send(baseOptions);

    const params = sentParams();
    expect(params).toBeInstanceOf(EmailParams);
    expect(params.from).toEqual(new Sender('sender@example.com', 'Sender'));
    expect(params.to).toEqual([new Recipient('jane@example.com')]);
    expect(params.subject).toBe('Hello');
    expect(params.text).toBe('Hello text');
    expect(params.html).toBe('<p>Hello html</p>');
    expect(params.cc).toBeUndefined();
    expect(params.bcc).toBeUndefined();
    expect(params.reply_to).toBeUndefined();
    expect(params.attachments).toBeUndefined();
  });

  it('returns the API response', async () => {
    const response = { statusCode: 202, body: '', headers: { 'x-message-id': 'abc' } };
    sendMock.mockResolvedValue(response);
    const { send } = provider.init({ apiKey: 'key' });
    await expect(send(baseOptions)).resolves.toBe(response);
  });

  it('uses html as text when text is missing, and text as html when html is missing', async () => {
    const { send } = provider.init({ apiKey: 'key' });

    await send({ ...baseOptions, text: '' });
    let params = sendMock.mock.calls[0][0] as EmailParams;
    expect(params.text).toBe('<p>Hello html</p>');
    expect(params.html).toBe('<p>Hello html</p>');

    await send({ ...baseOptions, html: undefined as unknown as string });
    params = sendMock.mock.calls[1][0] as EmailParams;
    expect(params.text).toBe('Hello text');
    expect(params.html).toBe('Hello text');
  });

  it('accepts recipients as a comma-separated list or an array', async () => {
    const { send } = provider.init({ apiKey: 'key' });
    await send({
      ...baseOptions,
      to: ['Jane Doe <jane@example.com>', 'john@example.com, amy@example.com'],
      cc: '"Team, Inc" <team@example.com>, lead@example.com',
      bcc: ['audit@example.com'],
    });

    const params = sentParams();
    expect(params.to).toEqual([
      new Recipient('jane@example.com', 'Jane Doe'),
      new Recipient('john@example.com'),
      new Recipient('amy@example.com'),
    ]);
    expect(params.cc).toEqual([
      new Recipient('team@example.com', 'Team, Inc'),
      new Recipient('lead@example.com'),
    ]);
    expect(params.bcc).toEqual([new Recipient('audit@example.com')]);
  });

  it('leaves cc and bcc out when they are empty', async () => {
    const { send } = provider.init({ apiKey: 'key' });
    await send({ ...baseOptions, cc: '', bcc: [] });
    const params = sentParams();
    expect(params.cc).toBeUndefined();
    expect(params.bcc).toBeUndefined();
  });

  describe('sender', () => {
    it('falls back to settings.defaultFrom', async () => {
      const { send } = provider.init(
        { apiKey: 'key' },
        { defaultFrom: 'Default <default@example.com>' }
      );
      await send({ ...baseOptions, from: undefined });
      expect(sentParams().from).toEqual(new Sender('default@example.com', 'Default'));
    });

    it('prefers options.from over settings.defaultFrom', async () => {
      const { send } = provider.init({ apiKey: 'key' }, { defaultFrom: 'default@example.com' });
      await send(baseOptions);
      expect(sentParams().from).toEqual(new Sender('sender@example.com', 'Sender'));
    });

    it('uses the first address when from lists several', async () => {
      const { send } = provider.init({ apiKey: 'key' });
      await send({ ...baseOptions, from: 'first@example.com, second@example.com' });
      expect(sentParams().from).toEqual(new Sender('first@example.com'));
    });

    it('throws without calling the API when there is no sender', async () => {
      const { send } = provider.init({ apiKey: 'key' });
      await expect(send({ ...baseOptions, from: undefined })).rejects.toThrow(
        'Mailersend error: no sender. Set `from` or `settings.defaultFrom`.'
      );
      expect(sendMock).not.toHaveBeenCalled();
    });
  });

  describe('recipient', () => {
    it.each<[string | string[]]>([[''], [[]], [' , ']])(
      'throws without calling the API when to is %j',
      async (to) => {
        const { send } = provider.init({ apiKey: 'key' });
        await expect(send({ ...baseOptions, to })).rejects.toThrow(
          'Mailersend error: no recipient. Set `to`.'
        );
        expect(sendMock).not.toHaveBeenCalled();
      }
    );
  });

  describe('reply-to', () => {
    it('uses options.replyTo', async () => {
      const { send } = provider.init({ apiKey: 'key' });
      await send({ ...baseOptions, replyTo: 'Support <support@example.com>' });
      expect(sentParams().reply_to).toEqual(new Recipient('support@example.com', 'Support'));
    });

    it('uses only the first address when several are given', async () => {
      const { send } = provider.init({ apiKey: 'key' });
      await send({ ...baseOptions, replyTo: ['one@example.com', 'two@example.com'] });
      expect(sentParams().reply_to).toEqual(new Recipient('one@example.com'));
    });

    it('falls back to settings.defaultReplyTo', async () => {
      const { send } = provider.init(
        { apiKey: 'key' },
        { defaultReplyTo: 'reply@example.com, other@example.com' }
      );
      await send(baseOptions);
      expect(sentParams().reply_to).toEqual(new Recipient('reply@example.com'));
    });

    it('prefers options.replyTo over settings.defaultReplyTo', async () => {
      const { send } = provider.init({ apiKey: 'key' }, { defaultReplyTo: 'default@example.com' });
      await send({ ...baseOptions, replyTo: 'support@example.com' });
      expect(sentParams().reply_to).toEqual(new Recipient('support@example.com'));
    });
  });

  describe('attachments', () => {
    it('maps attachments and defaults disposition to "attachment"', async () => {
      const { send } = provider.init({ apiKey: 'key' });
      await send({
        ...baseOptions,
        attachments: [
          { content: 'YmFzZTY0', filename: 'file.txt' },
          { content: 'aW1hZ2U=', filename: 'logo.png', disposition: 'inline', id: 'logo' },
        ],
      });

      expect(sentParams().attachments).toEqual([
        new Attachment('YmFzZTY0', 'file.txt', 'attachment', undefined),
        new Attachment('aW1hZ2U=', 'logo.png', 'inline', 'logo'),
      ]);
    });

    it('leaves attachments out when the list is empty', async () => {
      const { send } = provider.init({ apiKey: 'key' });
      await send({ ...baseOptions, attachments: [] });
      expect(sentParams().attachments).toBeUndefined();
    });
  });

  describe('errors', () => {
    it('uses the message from the API response body', async () => {
      sendMock.mockRejectedValue({
        statusCode: 422,
        body: { message: 'The from.email must be verified.' },
        headers: {},
      });
      const { send } = provider.init({ apiKey: 'key' });
      await expect(send(baseOptions)).rejects.toThrow(
        'Mailersend error: The from.email must be verified.'
      );
    });

    it('uses the message of a thrown Error', async () => {
      sendMock.mockRejectedValue(new Error('getaddrinfo ENOTFOUND api.mailersend.com'));
      const { send } = provider.init({ apiKey: 'key' });
      await expect(send(baseOptions)).rejects.toThrow(
        'Mailersend error: getaddrinfo ENOTFOUND api.mailersend.com'
      );
    });

    it('uses the status code when the API response has no message', async () => {
      sendMock.mockRejectedValue({
        statusCode: 503,
        body: '<html>Unavailable</html>',
        headers: {},
      });
      const { send } = provider.init({ apiKey: 'key' });
      await expect(send(baseOptions)).rejects.toThrow(
        'Mailersend error: request failed with status 503'
      );
    });

    it('stringifies other thrown values', async () => {
      sendMock.mockRejectedValue('boom');
      const { send } = provider.init({ apiKey: 'key' });
      await expect(send(baseOptions)).rejects.toThrow('Mailersend error: boom');
    });

    it('rejects with an Error instance', async () => {
      sendMock.mockRejectedValue({ statusCode: 401, body: { message: 'Unauthenticated.' } });
      const { send } = provider.init({ apiKey: 'key' });
      await expect(send(baseOptions)).rejects.toBeInstanceOf(Error);
    });
  });
});

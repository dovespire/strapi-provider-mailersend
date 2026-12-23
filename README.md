<p align="center">
     <img src="https://raw.githubusercontent.com/dovespire/strapi-provider-mailersend/main/docs/mailersend-provider.png" alt="Strapi provider mailersend" width="100">
</p>

<h1 align="center">
  MailerSend Provider for Strapi
</h1>

<p align="center">Provider plugin for send emails using <a href="https://www.mailersend.com/">mailersend</a> in <a href="https://strapi.io/" target="_blank">Strapi</a>.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/strapi-provider-mailersend">
    <img src="https://img.shields.io/npm/v/strapi-provider-mailersend" alt="Version">
    <img src="https://img.shields.io/npm/l/strapi-provider-mailersend" alt="License">
  </a>
</p>

<p align="center">
  <a href="https://dovespire.com/products/mailersend-provider">Website</a> · <a href="https://dovespire.com/docs/mailersend-provider">Documentation</a>
</p>

The Strapi Provider MailerSend Plugin is a custom provider plugin for Strapi which allows to send emails using your [mailersend](https://www.mailersend.com) with strapi email plugin.

## ⚙️ Installation

To install the The Strapi Provider MailerSend Plugin, simply run one of the following command:

```
npm install strapi-provider-mailersend
```

```
yarn add strapi-provider-mailersend
```

## ⚡️ Usage

### Configurations

| Variable                | Type                    | Description                                                                               | Required | Default   |
| ----------------------- | ----------------------- | ----------------------------------------------------------------------------------------- | -------- | --------- |
| provider                | string                  | The name of the provider you use                                                          | yes      |           |
| providerOptions         | object                  | Options for mailersend provider                                                           | yes      |           |
| providerOptions.apiKey  | string                  | [API Key](https://www.mailersend.com/help/managing-api-tokens) of your mailersend account | yes      |           |
| settings                | object                  | Settings                                                                                  | no       | {}        |
| settings.defaultFrom    | string                  | Default sender mail address                                                               | no       | undefined |
| settings.defaultReplyTo | string \| array<string> | Default address or addresses the receiver is asked to reply to                            | no       | undefined |

### Example

**Path -** `config/plugins.js` or `config/plugins.ts`

```ts
module.exports = ({ env }) => ({
  // ...
  email: {
    config: {
      provider: 'strapi-provider-mailersend',
      providerOptions: {
        apiKey: env('MAILERSEND_API_KEY'), // Required
      },
      settings: {
        defaultFrom: 'from@example.com',
        defaultReplyTo: 'replyto@example.com',
      },
    },
  },
  // ...
});
```

### Sending

```ts
await strapi.plugin('email').service('email').send({
  to: ['Jane Doe <jane@example.com>', 'john@example.com'], // or 'jane@example.com, john@example.com'
  cc: 'team@example.com',
  bcc: ['audit@example.com'],
  replyTo: 'support@example.com',
  subject: 'Hello',
  html: '<p>Hello</p>',
});
```

- `to`, `cc` and `bcc` accept one address, a comma-separated list or an array. Each address can be `email@example.com` or `Name <email@example.com>`.
- MailerSend allows one reply-to address. If `replyTo` (or `settings.defaultReplyTo`) lists several, the first one is used. When neither is set, no reply-to is sent.
- A sender is required: pass `from` or set `settings.defaultFrom`.

## 👍 Contribute

If you want to say **Thank You** and/or support the active development of `Strapi Provider MailerSend`:

1. Add a [GitHub Star](https://github.com/dovespire/strapi-provider-mailersend/stargazers) to the project.
2. Support the project by donating a [cup of coffee](https://buymeacoff.ee/dulajdeshan).

## 🧾 License

This plugin is licensed under the MIT License. See the [MIT License](https://opensource.org/license/mit) for more information.

This provider is not affiliated with, endorsed by or sponsored by Strapi Solutions SAS or MailerSend. Strapi is a trademark of Strapi Solutions SAS. MailerSend is a trademark of its owner and is named only to say which service the provider sends email through.

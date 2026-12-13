import {getRequestConfig} from 'next-intl/server';
import {routing} from './routing';

export default getRequestConfig(async ({requestLocale}) => {
  // This typically corresponds to the `[locale]` segment
  let locale = await requestLocale;

  // Ensure that the incoming locale is valid
  if (!locale || !routing.locales.includes(locale as any)) {
    locale = routing.defaultLocale;
  }

  const [{ default: baseMessages }, { default: handover }] = await Promise.all([
    import(`../messages/${locale}.json`),
    import(`../messages/handover/${locale}.json`),
  ]);

  return {
    locale,
    messages: {
      ...baseMessages,
      adminSignIn: handover.adminSignIn,
      editorial: handover.editorial,
      common: { ...baseMessages.common, nav: { ...baseMessages.common.nav, ...handover.common.nav } },
    },
    timeZone: 'UTC',
    now: new Date(),
    // Optional: Configure formats for dates, numbers, etc.
    formats: {
      dateTime: {
        short: {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        },
        long: {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: 'numeric',
          minute: 'numeric'
        }
      },
      number: {
        precise: {
          maximumFractionDigits: 5
        }
      }
    }
  };
});

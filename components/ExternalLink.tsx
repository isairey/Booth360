
import { Link, type Href } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import type { ComponentProps } from 'react';
import { Platform } from 'react-native';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

type ExternalLinkProps = Omit<
  ComponentProps<typeof Link>,
  'href' | 'target' | 'onPress'
> & {
  href: string;
};

/* -------------------------------------------------------------------------- */
/*                                COMPONENT                                   */
/* -------------------------------------------------------------------------- */

/**
 * ExternalLink
 *
 * Componente para abrir enlaces externos.
 *
 * Web:
 * - Abre el enlace en una nueva pestaña.
 *
 * Android / iOS:
 * - Abre el enlace mediante el navegador del sistema.
 */
export function ExternalLink({
  href,
  ...props
}: ExternalLinkProps) {
  const handlePress: ComponentProps<typeof Link>['onPress'] =
    async (event) => {
      if (Platform.OS !== 'web') {
        event.preventDefault();
        await openBrowserAsync(href);
      }
    };

  return (
    <Link
      href={href as Href}
      target="_blank"
      onPress={handlePress}
      {...props}
    />
  );
}

export default ExternalLink;

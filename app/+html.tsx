
import type { PropsWithChildren } from 'react';

export default function Root({
  children,
}: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="UTF-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0"
        />
        <meta name="theme-color" content="#101210" />
        <title>Booth360</title>
      </head>

      <body style={{ margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  );
}

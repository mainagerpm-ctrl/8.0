import Head from 'next/head';

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{`*{box-sizing:border-box}body{margin:0;font-family:'Inter',system-ui,sans-serif}`}</style>
      </Head>
      <Component {...pageProps} />
    </>
  );
}

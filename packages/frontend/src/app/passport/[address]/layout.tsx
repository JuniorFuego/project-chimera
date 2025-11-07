import { Metadata } from 'next';

interface PageProps {
  params: { address: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { address } = params;
  
  // In a real app, you'd fetch passport data here
  const passportTitle = `${address.slice(0, 8)}...${address.slice(-6)} - Cosmic Passport`;
  const description = `View the cosmic achievements and gaming journey of ${address}. Explore their constellation of accomplishments across the Project Chimera gaming universe.`;
  
  return {
    title: passportTitle,
    description,
    openGraph: {
      title: passportTitle,
      description,
      type: 'profile',
      url: `https://chimera.network/passport/${address}`,
      images: [
        {
          url: `https://api.chimera.network/passport/${address}/og-image`,
          width: 1200,
          height: 630,
          alt: `${address} Cosmic Passport`,
        },
      ],
      siteName: 'Project Chimera',
    },
    twitter: {
      card: 'summary_large_image',
      title: passportTitle,
      description,
      images: [`https://api.chimera.network/passport/${address}/og-image`],
      creator: '@ProjectChimera',
    },
    robots: {
      index: true,
      follow: true,
    },
    keywords: [
      'web3 gaming',
      'blockchain achievements',
      'gaming passport',
      'cosmic achievements',
      'NFT gaming',
      'Project Chimera',
      'soul bound tokens',
      'gaming interoperability'
    ],
  };
}

export default function PassportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900/20 to-purple-900/20">
      {children}
    </div>
  );
}
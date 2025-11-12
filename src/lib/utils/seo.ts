import type { Metadata } from 'next'

interface GenerateMetadataParams {
  title: string
  description: string
  keywords?: string[]
  url?: string
  image?: string
}

export function generateMetadata({
  title,
  description,
  keywords = [],
  url = '',
  image,
}: GenerateMetadataParams): Metadata {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://enterprise.machinehack.com'
  const fullUrl = url ? `${siteUrl}${url}` : siteUrl

  return {
    title,
    description,
    keywords: keywords.join(', '),
    openGraph: {
      title,
      description,
      url: fullUrl,
      siteName: 'MachineHack Enterprise',
      type: 'website',
      ...(image && { images: [{ url: image }] }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(image && { images: [image] }),
    },
    alternates: {
      canonical: fullUrl,
    },
  }
}


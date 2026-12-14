import { defineCollection, z } from '@nuxt/content'

// Export collections
export const collections = {
  // Define collection using `defineCollection` utility
  news: defineCollection({
    // Specify the type of content in this collection
    type: 'page',
    // Load every file matching this pattern
    source: 'news/**/*.md',
    // Define custom schema for this collection
    schema: z.object({
      date: z.date(),
      image: z.object({
        src: z.string(),
        alt: z.string()
      }),
      badge: z.string()
    })
  }),
  diary: defineCollection({
    // Specify the type of content in this collection
    type: 'page',
    // Load every file matching this pattern
    source: 'diary/*.md',
    // Define custom schema for this collection
    schema: z.object({
      price: z.string(),
      date: z.date(),
      image: z.object({
        src: z.string(),
        alt: z.string()
      }),
      image2: z.object({
        src: z.string(),
        alt: z.string()
      }),
      badge: z.string(),
      body: z.string()
    })
  }),
  items: defineCollection({
    // Specify the type of content in this collection
    type: 'page',
    // Load every file matching this pattern
    source: 'items/**/*.md',
    // Define custom schema for this collection
    schema: z.object({
      price: z.string(),
      image: z.object({
        src: z.string(),
        alt: z.string()
      }),
      image2: z.object({
        src: z.string(),
        alt: z.string()
      }),
      badge: z.string()
    })
  }),
  coll: defineCollection({
    // Specify the type of content in this collection
    type: 'page',
    // Load every file matching this pattern
    source: 'items/2027ss/*.md',
    // Define custom schema for this collection
    schema: z.object({
      price: z.string(),
      image: z.object({
        src: z.string(),
        alt: z.string()
      }),
      image2: z.object({
        src: z.string(),
        alt: z.string()
      }),
      badge: z.string()
    })
  }),
  articles: defineCollection({
    // Specify the type of content in this collection
    type: 'page',
    // Load every file matching this pattern
    source: 'articles/*.md',
    // Define custom schema for this collection
    schema: z.object({
      date: z.date(),
      category1: z.string(),
      category2: z.string(),
      category3: z.string(),
      chapter1: z.string(),
      body1: z.string(),
      chapter2: z.string(),
      body2: z.string(),
      chapter3: z.string(),
      body3: z.string(),
      chapter4: z.string(),
      body4: z.string(),
      image: z.object({
        src: z.string(),
        alt: z.string(),
        reference: z.string()
      }),
      image1: z.object({
        src: z.string(),
        alt: z.string(),
        reference: z.string()
      }),
      image2: z.object({
        src: z.string(),
        alt: z.string(),
        reference: z.string()
      }),
      image3: z.object({
        src: z.string(),
        alt: z.string(),
        reference: z.string()
      }),
      image4: z.object({
        src: z.string(),
        alt: z.string(),
        reference: z.string()
      }),
      badge: z.string(),
      author: z.string()
    })
  })
  
}

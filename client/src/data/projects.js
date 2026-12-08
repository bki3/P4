import originalData from './projectsData.json'

// Keep the original two articles and add four sample records.
// Later, the backend will provide these records instead.
export const projects = Array.from({ length: 6 }, (_, index) => {
  const id = index + 1
  const original = originalData.projects.find(
    (project) => project.id === id,
  )

  if (original) {
    return {
      ...original,

      // Temporary image until you add actual project screenshots.
      featuredImage: '/image/project_banner.jpg',
      imageAlt: 'Temporary project banner',
    }
  }

  return {
    id,
    title: `Project ${id}`,
    subtitle: 'Sample article ready for your project details.',
    category: 'Sample Project',
    tags: [],
    date: '',
    readTime: '',
    featuredImage: '/image/project_banner.jpg',
    imageAlt: 'Temporary project banner',

    overview: [
      'Replace this sample with an introduction to your project.',
      'Explain the problem it addresses and who will use it.',
    ],

    features: [
      'Describe an important project feature.',
      'Explain how the feature helps the user.',
    ],

    technologies: [],

    detailedContent: {
      planning: 'Describe how you planned the project.',
      implementation: 'Explain how you built the application.',
      challenges: 'Describe a challenge and how you solved it.',
      results: 'Explain the outcome and what you learned.',
    },

    links: {
      live: '',
      github: '',
      download: '',
    },
  }
})
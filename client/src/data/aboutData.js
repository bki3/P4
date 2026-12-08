// ==================================================
// ABOUT PAGE CONTENT
// For now, this file stores the page content locally.
// Later, we will retrieve it from the backend API.
// ==================================================

const aboutData = {
  // Banner content.
  banner: {
    title: 'The person behind the projects.',
    buttonText: 'View My Resumes',
    buttonLink: '/services#resumes',
  },

  // Each entry becomes a separate paragraph.
  story: {
    title: 'Getting to Know Me',
    paragraphs: [
      'I’m Bi Irie, originally from Ivory Coast, a husband and father with a passion for learning and technology. My background includes Bioanthropology at the University of Abidjan and a technical degree in Quality Control.',

      'After moving to the United States, I continued my education at Essex County College, earning an Associate of Science in Computer Information Systems in May 2023. I’m now studying Information Systems at NJIT with an Information Technology minor, with an expected graduation in April 2027.',

      'I’m interested in backend development, data engineering, and IT support. I enjoy understanding how systems work and building practical solutions that help people.',
    ],
  },

  // Schools appear in the order listed here.
  // An empty image means we will display a school icon.
  schools: [
    {
      id: 'njit',
      name: 'New Jersey Institute of Technology',
      program: 'Information Systems',
      detail: 'Minor in Information Technology',
      dateLabel: 'Expected graduation: April 2027',
      image: '/image/NJIT.jpg',
    },
    {
      id: 'essex',
      name: 'Essex County College',
      program: 'Associate of Science in Computer Information Systems',
      detail: '',
      dateLabel: 'Graduated May 2023',
      image: '',
    },
    {
      id: 'abidjan',
      name: 'Abidjan University',
      program: 'Bioanthropology',
      detail: '',
      dateLabel: '',
      image: '',
    },
  ],

  // Each professor becomes a compact sidebar card.
  // Add more entries here until the CMS is connected.
  professors: [
    {
      id: 'mark-chiusano',
      name: 'Mark Chiusano',
      school: 'NJIT',
      image: '/image/Mark Chiusano.jpg',
      profileUrl: 'https://people.njit.edu/profile/chiusano',
    },
  ],

 // Company logos and content for the experience timeline.
experiences: [
  {
    id: 'united',
    company: 'United Airlines',
    role: 'Ramp Lead Agent',
    image: '/image/united-logo.png',
    dateLabel: '',
    description:
      'Coordinating ramp activities and working with a team to support daily flight operations.',
  },
  {
    id: 'mountainside',
    company: 'Mountainside Medical Center',
    role: 'Patient Transport Dispatcher',
    image: '/image/mountainside-logo.png',
    dateLabel: '',
    description:
      'Coordinating patient transportation and communicating with hospital teams.',
  },
  {
    id: 'amazon',
    company: 'Amazon',
    role: 'Fulfillment Team Member',
    image: '/image/amazon-logo.svg.webp',
    dateLabel: '',
    description:
      'Working in a fast-paced environment with a focus on teamwork and organization.',
  },
],
}

// Makes this content available to About.jsx.
export default aboutData
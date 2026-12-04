// Hand-written HTML posts in public/blog. New posts are written in Pages CMS
// (Markdown in src/content/blog) and merged in below.
import markdownPosts from 'virtual:blog-posts'

const htmlPosts = [
  {
    id: 'BC-SOLUTIONS-001',
    title: 'View Attachment File Related to Sales Order on Archived Sales Order',
    date: 'January 18, 2026',
    excerpt: 'Create a Dynamics Link Factbox to view Attachment File base on complex condition.',
    tags: ['Factboxes', 'SetTableView', 'Page.Update'],
    contentFile: '/blog/bc001.html'
  },
  {
    id: 'BC-SOLUTIONS-002',
    title: 'Handling Slow API Calls with Page Background Tasks',
    date: 'January 19, 2026',
    excerpt: 'Using Background Process to call parallel API and update result to Sales Order Realtime.',
    tags: ['CurrPage.EnqueueBackgroundTask', 'OnPageBackgroundTaskCompleted', 'OnPageBackgroundTaskError'],
    contentFile: '/blog/bc002.html'
  },
  {
    id: 'BC-SOLUTIONS-003',
    title: 'Printing Attachment File(PDF) by Batch',
    date: 'January 22, 2026',
    excerpt: 'Print Multiple Sales Order Attachment File at the same time with specified Printer.',
    tags: ['Report.Print', 'OnAfterDocumentReady', 'RecRef'],
    contentFile: '/blog/bc003.html'
  },
  {
    id: 'BC-SOLUTIONS-004',
    title: 'Delete History Data by Batch',
    date: 'January 29, 2026',
    excerpt: 'Delete Change Log Entry with specified number record',
    tags: ['Job Queue Entry', 'Record.Next', 'Record.Truncate', 'ProcessingOnly'],
    contentFile: '/blog/bc004.html'
  },
  {
    id: 'BC-SOLUTIONS-005',
    title: 'Performance vs. Maintainability: Why Dictionary of [JsonObject] is the Superior Choice in AL',
    date: 'March 18, 2026',
    excerpt: 'Learn when to use Dictionary of [Text, Text] vs JsonObject for optimal performance and scalability.',
    tags: ['Data Structures', 'Performance', 'JsonObject', 'Dictionary'],
    contentFile: '/blog/bc005.html'
  },
  {
    id: 'BC-SOLUTIONS-006',
    title: 'Dynamic Report Sorting: Synchronizing Page Views with Reports',
    date: 'March 30, 2026',
    excerpt: 'Copy customer sorting, filter from page to report.',
    tags: ['#Record.GetView', '#Record.SetView', '#Report.SetTableView'],
    contentFile: '/blog/bc006.html'
  },
  {
    id: 'BC-SOLUTIONS-007',
    title: 'Mastering RDLC: Creating a Smart 2-Column Report for Warehouse Labels',
    date: 'April 7, 2026',
    excerpt: 'Implement a dynamic 2-column RDLC layout for warehouse labels using AL Dictionary indexing and SSRS filtering to maximize 4x6 label space.',
    tags: ['RDLC', 'SSRS', 'AL Dictionary', 'Warehouse Logistics'],
    contentFile: '/blog/bc007.html'
  },
  {
    id: 'BC-SOLUTIONS-008',
    title: 'Visual Branding: Adding Logos to Shipping Agents & Exporting to Excel',
    date: 'April 17, 2026',
    excerpt: 'Add logo support to Shipping Agents using the Media type, display them via a FactBox, and stream images into Excel/PDF SSRS reports.',
    tags: ['Media', 'InStream', 'FactBox', 'SSRS'],
    contentFile: '/blog/bc008.html'
  },
  {
    id: 'BC-SOLUTIONS-009',
    title: 'Multi-Localization Setup: Installing US and W1 Versions on the Same Server',
    date: 'May 10, 2026',
    excerpt: 'Install Multiple Business Central Instance in same Server.',
    tags: ['BC On-Prem', 'PowerShell', 'SQL Server', 'IIS'],
    contentFile: '/blog/bc009.html'
  },
  {
    id: 'BC-SOLUTIONS-010',
    title: 'Mastering RDLC: Fixing Report Layouts Without Using Footers',
    date: 'May 20, 2026',
    excerpt: 'Fix dynamic height issues in RDLC reports by embedding list controls inside a fixed Rectangle container instead of relying on footers or dataset spacers.',
    tags: ['SSRS', 'RDLC', 'Report', 'Rectangle'],
    contentFile: '/blog/bc010.html'
  },
  {
    id: 'BC-SOLUTIONS-011',
    title: 'How IsolatedStorage Saved Me from Spamming APIs for Access Tokens',
    date: 'August 23, 2026',
    excerpt: 'Optimize Business Central API calls and avoid HTTP 429 rate limits by caching OAuth 2.0 Access Tokens in IsolatedStorage across background sessions.',
    tags: ['API', 'IsolatedStorage', 'Token Cache', 'OAuth 2.0', 'AL Programming'],
    contentFile: '/blog/bc011.html'
  },
  {
    id: 'BC-SOLUTIONS-012',
    title: 'resourceExposurePolicy: Protect Your IP or Enable Debugging?',
    date: 'October 5, 2026',
    excerpt: 'A practical guide to mastering resourceExposurePolicy in Business Central: protecting your IP without sacrificing debugging and integration.',
    tags: ['App.json', 'Configuration', 'Debugging', 'ISV'],
    contentFile: '/blog/bc012.html'
  },
  {
    id: 'BC-SOLUTIONS-013',
    title: 'Using Conditional Directives to Adopt New AL Features Early Without Breaking Production',
    date: 'October 18, 2026',
    excerpt: 'Using Conditional Directives, you can safely write modern code using new methods like Record.IsDirty() today, build cleanly for Production now, and activate the new capabilities with a single configuration update when the time comes.',
    tags: ['Conditional Directives', 'CLEAN28', 'app.json', 'preprocessorSymbols'],
    contentFile: '/blog/bc013.html'
  },
  {
    id: 'BC-SOLUTIONS-014',
    title: 'How to Create a Virtual Printer for DEV/TEST Reports in Business Central',
    date: 'October 20, 2026',
    excerpt: 'Testing reports in a Business Central Sandbox without a physical printer? Learn how to build a Virtual Printer in AL to test custom paper sizes and download PDFs.',
    tags: ['Report', 'Printer', 'Customization'],
    contentFile: '/blog/bc014.html'
  },
  {
    id: 'BC-SOLUTIONS-015',
    title: 'It Builds in VS Code. Why Does AL-Go Fail?',
    date: 'December 4, 2026',
    excerpt: 'My AL app built in VS Code, but GitHub couldn’t find a package it needed. Here’s what I changed in AL-Go.',
    tags: ['AL-Go', 'GitHub Actions', 'AL1022', 'Dependencies'],
    contentFile: '/blog/bc015.html'
  }
]

// Oldest first; BlogTab reverses it for display
export const blogPosts = [...htmlPosts, ...markdownPosts]
  .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))

export const blogDataMap = blogPosts.reduce((acc, post) => {
  acc[post.id] = post
  return acc
}, {})

const lightCodeTheme = require('prism-react-renderer/themes/github');
const darkCodeTheme = require('prism-react-renderer/themes/dracula');

// With JSDoc @type annotations, IDEs can provide config autocompletion
/** @type {import('@docusaurus/types').DocusaurusConfig} */
(module.exports = {
  title: 'Physical AI & Humanoid Robotics',
  tagline: 'Bridging Digital AI to Physical Humanoids',
  url: 'https://ghazzete.github.io',
  baseUrl: '/ai-book/',
  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',
  favicon: 'img/favicon.ico',
  organizationName: 'Ghazzete', // Usually your GitHub org/user name.
  projectName: 'ai-book', // Usually your repo name.

  presets: [
    [
      '@docusaurus/preset-classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: require.resolve('./sidebars.js'),
          // Please change this to your repo.
          editUrl: 'https://github.com/Ghazzete/ai-book/edit/main/docusaurus-book/',
        },
        blog: {
          showReadingTime: true,
          // Please change this to your repo.
          editUrl:
            'https://github.com/Ghazzete/ai-book/edit/main/docusaurus-book/blog/',
        },
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
      }),
    ],
  ],

  plugins: [
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      algolia: {
        // The application ID provided by Algolia
        appId: 'YOUR_APP_ID',

        // Public API key (it is safe to commit this)
        apiKey: 'YOUR_SEARCH_API_KEY',

        indexName: 'ai-book',

        // Optional: see doc section below
        contextualSearch: true,

        // Optional: Specify domains where the navigation should occur through window.location instead on history.push. Useful when our Algolia config crawls multiple documentation sites and we want to navigate with window.location.href to them.
        externalUrlRegex: 'external\\.com|domain\\.com',

        // Optional: Replace parts of the item URLs from Algolia. Useful when using the same search index for multiple deployments using a different baseUrl. You can use regexp or string in the `from` param. For example: localhost:3000 vs myCompany.com/docs
        replaceSearchResultPathname: {
          from: '/docs/', // or as RegExp: /\/docs\//
          to: '/',
        },

        // Optional: Algolia search parameters
        searchParameters: {},

        // Optional: path for search page that enabled by default (`false` to disable it)
        searchPagePath: 'search',
      },
      navbar: {
        title: 'Physical AI & Humanoid Robotics',
        logo: {
          alt: 'Physical AI & Humanoid Robotics Logo',
          src: 'img/robotics-logo.svg',
        },
        items: [
          {
            type: 'doc',
            docId: 'intro/index',
            position: 'left',
            label: 'Introduction',
          },
          {
            type: 'doc',
            docId: 'module-1-ros2/index',
            position: 'left',
            label: 'ROS 2 Fundamentals',
          },
          {
            type: 'doc',
            docId: 'module-2-simulation/index',
            position: 'left',
            label: 'Physics Simulation',
          },
          {
            type: 'doc',
            docId: 'module-3-ai-brain/index',
            position: 'left',
            label: 'AI Brain',
          },
          {
            type: 'doc',
            docId: 'module-4-vla/index',
            position: 'left',
            label: 'Vision-Language-Action',
          },
          {
            href: 'https://github.com/Ghazzete/ai-book',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Modules',
            items: [
              {
                label: 'Introduction',
                to: '/docs/intro/index',
              },
              {
                label: 'ROS 2 Fundamentals',
                to: '/docs/module-1-ros2/index',
              },
              {
                label: 'Physics Simulation',
                to: '/docs/module-2-simulation/index',
              },
              {
                label: 'AI Brain',
                to: '/docs/module-3-ai-brain/index',
              },
              {
                label: 'Vision-Language-Action',
                to: '/docs/module-4-vla/index',
              },
            ],
          },
          {
            title: 'Community',
            items: [
              {
                label: 'ROS Answers',
                href: 'https://answers.ros.org/',
              },
              {
                label: 'Robotics Stack Exchange',
                href: 'https://robotics.stackexchange.com/',
              },
              {
                label: 'Gazebo Sim',
                href: 'https://gazebosim.org/',
              },
            ],
          },
          {
            title: 'More',
            items: [
              {
                label: 'GitHub',
                href: 'https://github.com/Ghazzete/ai-book',
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Physical AI & Humanoid Robotics. Built with Docusaurus.`,
      },
      prism: {
        theme: lightCodeTheme,
        darkTheme: darkCodeTheme,
      },
    }),
});

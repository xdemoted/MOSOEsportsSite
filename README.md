# Moso Esports Site

## Primary Directories
### Front-End
#### Public
- /public - All media viewable by anyone
- /*/assets - Static route for website content
- /\*/assets/modules - loadable website content with custom functionality
- /public/assets/shared - content shared between multiple pages - will eventually become modules
- /public/views - Website pages
#### Protected
- /protected - All media covered by Permissions
- /protected/views/navigation.html - Navigations loads on every dashboard page, and will load the necessary content automatically
- /protected/assets/pages - Pages loaded by Navigation
- /protected/assets/overlays - Contains pages used to display stream overlays for game scoring

### Back-End
- /src/container - DependencyInjection - Files tagged as "@Singleton" are automatically loaded in order of dependency
- /src/server/handler - Data handling methods
- /src/server/routes - All classes that handle page routing on the server
- /src/server/storage - Storage handling
- /src/server/storage/handlers - Classes that load their own data table, each has GET, REMOVE, and UPDATE
- /src/server/storage/sources - Configable sources for data, defaults to JSON
- /src/server/storage/types - Formatting for each data record
- /src/server/types - API types
- /src/server/index.ts - Entry point for server startup
- /src/index.ts - Entry point for the app
-/.env - Config for all values needed to run the server
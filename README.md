# AgroSphere Insights

Senior Full-Stack Developer.

Project: "Integrated Agro-Ecosystem Platform" (Wheat, Oil Palm, & Livestock).

1. Authentication & Security:

Build a professional Login and Signup screen using Supabase Auth.

Crucial: Include a "Forgot Password?" button on the Login card that triggers the Supabase password reset flow.

2. Navigation & Localization:

Sidebar navigation: Dashboard, Wheat Management, Oil Palm Analytics, Livestock Tracking, and Market Insights.

Language Toggle: Place a "Language" dropdown in the top-right header with English and Hindi options. The UI must be ready to swap text for all labels and buttons when toggled.

3. Agricultural Modules:

Wheat Management: Use a grid of cards for plots. Each card must include: Plot Name, Length (meters), Breadth (meters), and an auto-calculated Total Area.

Livestock Tracking: Create a table/list for animal management. Include a "Capture Photo" button (camera icon) that opens a camera interface to take a picture of the animal instead of just typing a name.

Oil Palm: A health monitoring dashboard with status badges (Healthy, Infected, Pending Scan).

4. Backend & Logic (Supabase):

Setup tables for plots (id, name, length, breadth, area), livestock (id, tag_id, photo_url, health_score), and system_settings (for language preferences).

Use Emerald-700 as the primary brand color. Use Lucide-react for all icons and Shadcn UI for the components.

Ensure the "Total Area" calculation logic is handled in the frontend state ($Area = Length \times Breadth$).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://agro-eco-ai.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/94f157dd-385f-4a26-8a13-81f9358ae761).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitLab and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

# GitHub to Todoist Sync

A simple Node.js application that syncs tasks from a GitHub Project (v2) to Todoist with automatic duplicate detection.

## Features

- 📥 Fetches **all** items from a GitHub Project (v2) with automatic pagination
- 🔍 Filters by assignee, status, and priority
- ✅ Creates corresponding tasks in a Todoist project
- 🚫 Avoids duplicates by checking existing Todoist tasks
- 🔗 Includes GitHub URLs in task descriptions for easy reference
- 🎯 Sets all tasks to priority 2 and due today
- 🏢 Supports both User and Organization projects

## Prerequisites

- Node.js (v18 or higher recommended)
- A GitHub account with a Project (v2)
- A Todoist account with API access

## Setup

1. Clone this repository and install dependencies:

```bash
npm install
```

2. Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

3. Configure your API credentials in `.env`:

### GitHub Configuration

- **GITHUB_TOKEN**: Create a Personal Access Token at https://github.com/settings/tokens
  - Required scopes: `repo`, `read:project`
- **GITHUB_OWNER**: Your GitHub username or organization name
- **GITHUB_PROJECT_NUMBER**: The project number (visible in the project URL, e.g., `/users/USERNAME/projects/NUMBER`)

### Todoist Configuration

- **TODOIST_API_TOKEN**: Get your API token from https://todoist.com/app/settings/integrations/developer
- **TODOIST_PROJECT_ID**: The numeric ID of your Todoist project
  - **Method 1**: Open your project in Todoist browser, check the URL: `https://todoist.com/app/project/2203456789` (the number is your ID)
  - **Method 2**: Run the helper script: `node list-projects.js` to see all your projects with their IDs

### Filtering (Optional)

You can filter which GitHub items to sync by adding these optional environment variables:

- **FILTER_ASSIGNEE**: Only sync issues assigned to this GitHub username (e.g., `myusername`)
- **FILTER_STATUSES**: Only sync items with these statuses (comma-separated, e.g., `Todo,In Progress`)
- **FILTER_PRIORITIES**: Only sync items with these priorities (comma-separated, e.g., `Now,🚨 Critical 🚨`)

**Example:**
```env
FILTER_ASSIGNEE=myusername
FILTER_STATUSES=Todo,In Progress
FILTER_PRIORITIES=Now,🚨 Critical 🚨
```

This will only sync issues that are:
- Assigned to `myusername` AND
- Have status "Todo" OR "In Progress" AND
- Have priority "Now" OR "🚨 Critical 🚨"

**Note:** Filter values must match your GitHub Project field names exactly (case-sensitive, including emojis). The code looks for fields named "Status" and "Prio" by default. If your field names are different, you'll need to update `github-client.js` accordingly.

Leave these variables empty or omit them to sync all items.

## Usage

Run the sync:

```bash
npm start
```

The script will:
1. Apply any filters you've configured (assignee, status, priority)
2. Fetch matching tasks from your GitHub project
3. Check for existing tasks in Todoist (by title)
4. Create new tasks in Todoist for any items not already synced
5. Display progress and results

## Task Mapping

Each synced task in Todoist includes:

| GitHub Field | Todoist Field | Value |
|-------------|---------------|-------|
| Title | Content (task title) | GitHub issue title |
| URL | Description | Link to the GitHub issue |
| - | Priority | Always set to 2 (medium) |
| - | Due Date | Always set to "today" |
| - | Project | Your specified Todoist project |

## Limitations

- Currently one-way sync only (GitHub → Todoist)
- Duplicate detection is based on exact title match
- Does not update existing Todoist tasks if GitHub items change
- Filter values must match exactly (case-sensitive, including emojis)
- All tasks are created with the same priority (2) and due date (today)

## Troubleshooting

### "Missing required environment variables"
Make sure all variables in `.env` are properly set.

### "Todoist API error: 403"
Check that your Todoist API token is valid and has the correct permissions.

### "GraphQL error" or GitHub API issues
Verify that:
- Your GitHub token has the required scopes
- The project number is correct
- You have access to the project

### No tasks are created
This might happen if:
- All tasks already exist in Todoist (check for duplicate titles)
- The GitHub project is empty
- There's an authentication issue
- Your filters are too restrictive (check the console output to see how many items matched)

### Filters not working as expected
- Make sure filter values match exactly (case-sensitive, including emojis)
- Check the field names in your GitHub project ("Status" and "Prio" are the expected names)
- Verify the assignee username is correct
- Run with `DEBUG=true npm start` to see all items before filtering
- Use the console output to see what filters are active

### Finding your Todoist project ID
Run the included helper script:
```bash
node list-projects.js
```

This will list all your Todoist projects with their IDs.

## License

MIT

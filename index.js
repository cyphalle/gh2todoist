import dotenv from 'dotenv';
import { GitHubClient } from './github-client.js';
import { TodoistClient } from './todoist-client.js';

// Load environment variables
dotenv.config();

async function main() {
  try {
    console.log('🚀 Starting GitHub to Todoist sync...\n');

    // Validate environment variables
    const requiredEnvVars = [
      'GITHUB_TOKEN',
      'GITHUB_OWNER',
      'GITHUB_PROJECT_NUMBER',
      'TODOIST_API_TOKEN',
      'TODOIST_PROJECT_ID'
    ];

    const missing = requiredEnvVars.filter(varName => !process.env[varName]);
    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }

    // Parse filter options
    const filters = {};

    if (process.env.FILTER_ASSIGNEE) {
      filters.assignee = process.env.FILTER_ASSIGNEE;
    }

    if (process.env.FILTER_STATUSES) {
      filters.statuses = process.env.FILTER_STATUSES.split(',').map(s => s.trim());
    }

    if (process.env.FILTER_PRIORITIES) {
      filters.priorities = process.env.FILTER_PRIORITIES.split(',').map(p => p.trim());
    }

    // Display active filters
    if (Object.keys(filters).length > 0) {
      console.log('🔍 Active filters:');
      if (filters.assignee) console.log(`   Assignee: ${filters.assignee}`);
      if (filters.statuses) console.log(`   Status: ${filters.statuses.join(', ')}`);
      if (filters.priorities) console.log(`   Priority: ${filters.priorities.join(', ')}`);
      console.log();
    }

    // Initialize clients
    const githubClient = new GitHubClient(
      process.env.GITHUB_TOKEN,
      process.env.GITHUB_OWNER,
      process.env.GITHUB_PROJECT_NUMBER,
      filters
    );

    const todoistClient = new TodoistClient(
      process.env.TODOIST_API_TOKEN,
      process.env.TODOIST_PROJECT_ID
    );

    // Fetch GitHub project items
    console.log('📥 Fetching tasks from GitHub project...');
    const githubItems = await githubClient.getProjectItems();
    console.log(`Found ${githubItems.length} matching items in GitHub project\n`);

    // Get existing Todoist tasks to avoid duplicates
    console.log('📋 Fetching existing Todoist tasks from "gh" project...');
    const existingTasks = await todoistClient.getTasks();
    const existingTaskTitles = new Set(existingTasks.map(t => t.content));
    console.log(`Found ${existingTasks.length} existing tasks in Todoist\n`);

    // Filter out items that already exist in Todoist
    const itemsToCreate = githubItems.filter(item => !existingTaskTitles.has(item.title));
    const skippedCount = githubItems.length - itemsToCreate.length;

    if (skippedCount > 0) {
      console.log(`⏭️  Skipping ${skippedCount} tasks that already exist in Todoist\n`);
    }

    if (itemsToCreate.length === 0) {
      console.log('✅ All tasks are already synced! No new tasks to create.');
    } else {
      console.log(`📝 Creating ${itemsToCreate.length} new tasks in Todoist...\n`);
    }

    // Create tasks in Todoist
    let successCount = 0;
    let failCount = 0;

    for (const item of itemsToCreate) {
      try {
        await todoistClient.createTask(item);
        console.log(`✓ Created: ${item.title}`);
        successCount++;
      } catch (error) {
        console.error(`✗ Failed to create: ${item.title}`);
        console.error(`  Error: ${error.message}`);
        failCount++;
      }
    }

    // Find and close orphaned tasks (in Todoist but no longer in GitHub filters)
    const githubItemTitles = new Set(githubItems.map(item => item.title));
    const orphanedTasks = existingTasks.filter(task => !githubItemTitles.has(task.content));

    let closedCount = 0;
    let closeFailCount = 0;

    if (orphanedTasks.length > 0) {
      console.log(`\n🗑️  Closing ${orphanedTasks.length} tasks no longer in GitHub filters...\n`);

      for (const task of orphanedTasks) {
        try {
          await todoistClient.closeTask(task.id);
          console.log(`✓ Closed: ${task.content}`);
          closedCount++;
        } catch (error) {
          console.error(`✗ Failed to close: ${task.content}`);
          console.error(`  Error: ${error.message}`);
          closeFailCount++;
        }
      }
    }

    console.log(`\n✨ Sync complete!`);
    console.log(`   Successfully created: ${successCount} tasks`);
    if (failCount > 0) {
      console.log(`   Failed to create: ${failCount} tasks`);
    }
    if (closedCount > 0) {
      console.log(`   Successfully closed: ${closedCount} tasks`);
    }
    if (closeFailCount > 0) {
      console.log(`   Failed to close: ${closeFailCount} tasks`);
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

main();

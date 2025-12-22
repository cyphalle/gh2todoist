import fetch from 'node-fetch';

export class TodoistClient {
  constructor(apiToken, projectId) {
    this.apiToken = apiToken;
    this.projectId = projectId;
    this.baseUrl = 'https://api.todoist.com/rest/v2';
  }

  async createTask(task) {
    try {
      const todoistTask = {
        content: task.title,
        description: task.url,
        project_id: this.projectId,
        priority: 2,
        due_string: 'today'
      };

      const response = await fetch(`${this.baseUrl}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiToken}`
        },
        body: JSON.stringify(todoistTask)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Failed to create task: ${task.title}`);
        console.error(`Response:`, errorText);
        throw new Error(`Todoist API error: ${response.status} - ${errorText}`);
      }

      const createdTask = await response.json();
      return createdTask;
    } catch (error) {
      console.error('Error creating Todoist task:', error);
      throw error;
    }
  }

  async closeTask(taskId) {
    try {
      const response = await fetch(`${this.baseUrl}/tasks/${taskId}/close`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Todoist API error: ${response.status} - ${errorText}`);
      }

      return true;
    } catch (error) {
      console.error('Error closing Todoist task:', error);
      throw error;
    }
  }

  async getTasks() {
    try {
      // Fetch all tasks, then filter by project (more reliable than query param)
      const response = await fetch(`${this.baseUrl}/tasks`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Todoist API error: ${response.status} - ${errorText}`);
      }

      const allTasks = await response.json();

      // Filter by project ID if specified
      if (this.projectId) {
        const filtered = allTasks.filter(task => String(task.project_id) === String(this.projectId));
        if (process.env.DEBUG === 'true') {
          console.log(`Filtered ${filtered.length} tasks from project ${this.projectId} (out of ${allTasks.length} total)`);
        }
        return filtered;
      }

      return allTasks;
    } catch (error) {
      console.error('Error fetching Todoist tasks:', error);
      throw error;
    }
  }

  formatDescription(task) {
    let description = '';

    if (task.body) {
      description += task.body + '\n\n';
    }

    description += `**GitHub URL:** ${task.url}\n`;
    description += `**Status:** ${task.status}\n`;
    description += `**State:** ${task.state}\n`;

    if (task.priority) {
      description += `**Priority:** ${task.priority}\n`;
    }

    if (task.labels && task.labels.length > 0) {
      description += `**Labels:** ${task.labels.join(', ')}\n`;
    }

    return description;
  }
}

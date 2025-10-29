import dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();

async function listProjects() {
  try {
    const response = await fetch('https://api.todoist.com/rest/v2/projects', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${process.env.TODOIST_API_TOKEN}`
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Error: ${response.status} - ${errorText}`);
      return;
    }

    const projects = await response.json();

    console.log('\nYour Todoist Projects:\n');
    projects.forEach(project => {
      console.log(`Name: ${project.name}`);
      console.log(`ID: ${project.id}`);
      console.log(`---`);
    });
  } catch (error) {
    console.error('Error:', error.message);
  }
}

listProjects();

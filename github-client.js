import { Octokit } from '@octokit/rest';

export class GitHubClient {
  constructor(token, owner, projectNumber, filters = {}) {
    this.octokit = new Octokit({ auth: token });
    this.owner = owner;
    this.projectNumber = projectNumber;
    this.filters = filters;
  }

  async getProjectItems() {
    try {
      // Try organization first, then fall back to user
      let items;

      try {
        items = await this.fetchOrgProjectItems();
      } catch (error) {
        if (error.message.includes('Could not resolve to a Organization')) {
          // Try as user instead
          items = await this.fetchUserProjectItems();
        } else {
          throw error;
        }
      }

      const mappedItems = items.map(item => {
        const content = item.content || {};
        const fieldValues = item.fieldValues?.nodes || [];

        // Extract custom field values
        const status = fieldValues.find(f => f.field?.name === 'Status')?.name || 'No Status';
        const priority = fieldValues.find(f => f.field?.name === 'Prio')?.name || '';
        const dueDate = fieldValues.find(f => f.field?.name === 'Due Date')?.date || null;

        // Extract assignees
        const assignees = content.assignees?.nodes?.map(a => a.login) || [];

        return {
          id: item.id,
          title: content.title || 'Untitled',
          body: content.body || '',
          state: content.state || 'open',
          url: content.url || '',
          labels: content.labels?.nodes?.map(l => l.name) || [],
          assignees,
          status,
          priority,
          dueDate
        };
      });

      // Debug logging
      if (process.env.DEBUG === 'true') {
        console.log('\n📋 All items before filtering:');
        mappedItems.forEach(item => {
          console.log(`  - ${item.title}`);
          console.log(`    Assignees: ${item.assignees.join(', ') || 'none'}`);
          console.log(`    Status: ${item.status}`);
          console.log(`    Priority: ${item.priority || 'none'}`);
        });
      }

      // Apply filters
      return this.applyFilters(mappedItems);
    } catch (error) {
      console.error('Error fetching GitHub project items:', error);
      throw error;
    }
  }

  async fetchOrgProjectItems() {
    let allItems = [];
    let hasNextPage = true;
    let cursor = null;

    while (hasNextPage) {
      const projectQuery = `
        query($owner: String!, $number: Int!, $cursor: String) {
          organization(login: $owner) {
            projectV2(number: $number) {
              id
              title
              items(first: 100, after: $cursor) {
                pageInfo {
                  hasNextPage
                  endCursor
                }
                nodes {
                id
                content {
                  ... on Issue {
                    title
                    body
                    state
                    url
                    labels(first: 10) {
                      nodes {
                        name
                      }
                    }
                    assignees(first: 10) {
                      nodes {
                        login
                      }
                    }
                  }
                  ... on PullRequest {
                    title
                    body
                    state
                    url
                  }
                  ... on DraftIssue {
                    title
                    body
                  }
                }
                fieldValues(first: 20) {
                  nodes {
                    ... on ProjectV2ItemFieldTextValue {
                      text
                      field {
                        ... on ProjectV2Field {
                          name
                        }
                      }
                    }
                    ... on ProjectV2ItemFieldDateValue {
                      date
                      field {
                        ... on ProjectV2Field {
                          name
                        }
                      }
                    }
                    ... on ProjectV2ItemFieldSingleSelectValue {
                      name
                      field {
                        ... on ProjectV2SingleSelectField {
                          name
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

      const result = await this.octokit.graphql(projectQuery, {
        owner: this.owner,
        number: parseInt(this.projectNumber),
        cursor: cursor
      });

      const items = result.organization.projectV2.items;
      allItems.push(...items.nodes);

      hasNextPage = items.pageInfo.hasNextPage;
      cursor = items.pageInfo.endCursor;

      if (hasNextPage) {
        console.log(`   Fetched ${allItems.length} items so far, fetching more...`);
      }
    }

    console.log(`   Total items fetched: ${allItems.length}`);
    return allItems;
  }

  async fetchUserProjectItems() {
    let allItems = [];
    let hasNextPage = true;
    let cursor = null;

    while (hasNextPage) {
      const projectQuery = `
        query($owner: String!, $number: Int!, $cursor: String) {
          user(login: $owner) {
            projectV2(number: $number) {
              id
              title
              items(first: 100, after: $cursor) {
                pageInfo {
                  hasNextPage
                  endCursor
                }
                nodes {
                id
                content {
                  ... on Issue {
                    title
                    body
                    state
                    url
                    labels(first: 10) {
                      nodes {
                        name
                      }
                    }
                    assignees(first: 10) {
                      nodes {
                        login
                      }
                    }
                  }
                  ... on PullRequest {
                    title
                    body
                    state
                    url
                  }
                  ... on DraftIssue {
                    title
                    body
                  }
                }
                fieldValues(first: 20) {
                  nodes {
                    ... on ProjectV2ItemFieldTextValue {
                      text
                      field {
                        ... on ProjectV2Field {
                          name
                        }
                      }
                    }
                    ... on ProjectV2ItemFieldDateValue {
                      date
                      field {
                        ... on ProjectV2Field {
                          name
                        }
                      }
                    }
                    ... on ProjectV2ItemFieldSingleSelectValue {
                      name
                      field {
                        ... on ProjectV2SingleSelectField {
                          name
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;

      const result = await this.octokit.graphql(projectQuery, {
        owner: this.owner,
        number: parseInt(this.projectNumber),
        cursor: cursor
      });

      const items = result.user.projectV2.items;
      allItems.push(...items.nodes);

      hasNextPage = items.pageInfo.hasNextPage;
      cursor = items.pageInfo.endCursor;

      if (hasNextPage) {
        console.log(`   Fetched ${allItems.length} items so far, fetching more...`);
      }
    }

    console.log(`   Total items fetched: ${allItems.length}`);
    return allItems;
  }

  applyFilters(items) {
    let filtered = items;

    // Filter by assignee
    if (this.filters.assignee) {
      filtered = filtered.filter(item =>
        item.assignees.includes(this.filters.assignee)
      );
    }

    // Filter by status
    if (this.filters.statuses && this.filters.statuses.length > 0) {
      filtered = filtered.filter(item =>
        this.filters.statuses.includes(item.status)
      );
    }

    // Filter by priority
    if (this.filters.priorities && this.filters.priorities.length > 0) {
      filtered = filtered.filter(item =>
        this.filters.priorities.includes(item.priority)
      );
    }

    return filtered;
  }
}

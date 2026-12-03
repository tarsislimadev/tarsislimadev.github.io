---
layout: post
title: "CrewAI: Multi-Agent AI Orchestration"
date: 2026-12-03 14:00:00 -0300
categories: ai agents crewai
---

# CrewAI: Multi-Agent AI Orchestration

CrewAI is an open-source Python framework for orchestrating role-playing, autonomous AI agents. It lets developers build teams ("crews") of specialized agents that collaborate to accomplish complex tasks.

## Core Concepts

- Agent: an autonomous unit with a `role`, `goal`, and `backstory`.
- Task: a specific assignment with a `description` and `expected_output`.
- Tool: capabilities agents use (search, scraping, custom functions).
- Process: how tasks are executed (`sequential` or `hierarchical`).
- Crew: the collective team of agents + tasks + process.

## Example: Research & Report Crew

```python
from crewai import Agent, Task, Crew, Process
from crewai_tools import SerperDevTool

search_tool = SerperDevTool()

researcher = Agent(
    role="Senior Data Researcher",
    goal="Uncover cutting-edge developments in {topic}",
    backstory="You're a seasoned researcher who finds relevant information.",
    tools=[search_tool],
    llm="openai/gpt-4o",
)

analyst = Agent(
    role="Reporting Analyst",
    goal="Create detailed reports from research findings",
    backstory="You turn complex data into clear reports.",
    llm="openai/gpt-4o",
)

research_task = Task(
    description="Research {topic} and list 10 relevant bullet points.",
    expected_output="A list of 10 bullet points.",
    agent=researcher,
)

report_task = Task(
    description="Expand the research into a full markdown report.",
    expected_output="A markdown report with sections per topic.",
    agent=analyst,
    context=[research_task],
    output_file="output/report.md",
)

crew = Crew(
    agents=[researcher, analyst],
    tasks=[research_task, report_task],
    process=Process.sequential,
    verbose=True,
)

result = crew.kickoff(inputs={"topic": "AI Agents"})
print(result)
```

## Hierarchical Process

Use a hierarchical process to let a manager agent delegate and validate work:

```python
crew = Crew(
    agents=[researcher, analyst],
    tasks=[research_task, report_task],
    process=Process.hierarchical,
    manager_llm="openai/gpt-4o",
)
```

## Flows: Event-Driven Control

Combine crews with deterministic Python logic using Flows:

```python
from crewai.flow.flow import Flow, start, listen
from crewai import Crew, Agent, Task

class AnalysisFlow(Flow):
    @start()
    def fetch_data(self):
        return {"sector": "tech", "timeframe": "1W"}

    @listen(fetch_data)
    def analyze(self, data):
        crew = Crew(
            agents=[Agent(role="Analyst", goal="Analyze {sector}")],
            tasks=[Task(description="Analyze {sector}", expected_output="Report", agent=...)],
        )
        return crew.kickoff(inputs=data)

flow = AnalysisFlow()
flow.kickoff()
```

## Installation

```bash
uv tool install crewai
crewai create crew my_project
cd my_project
crewai install
crewai run
```

## Resources

- Docs: https://docs.crewai.com
- GitHub: https://github.com/crewaiinc/crewai
- Examples: https://github.com/crewAIInc/crewAI-examples

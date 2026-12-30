@chat
Feature: Ask a question

  Background:
    Given I open Market Buddy
    And I go to the "Ask" tab

  @TC24 @smoke
  Scenario: Ask a question
    Given the AI will answer "Gold rose on a weak dollar"
    When I ask the question "Why did gold rise?"
    Then the chat shows "Why did gold rise?"
    And the chat shows "Gold rose on a weak dollar"

  @TC25
  Scenario: A follow-up includes the earlier question
    Given the AI will answer "First answer"
    When I ask the question "First question"
    Then the chat shows "First answer"
    When I ask the question "Second question"
    Then the AI is asked with web search about "First question"

  @TC26 @negative
  Scenario: A blank question is ignored
    When I ask the question "   "
    Then the chat is empty
    And the AI is not called

  @TC27 @negative
  Scenario: The question is restored after a failure
    Given the AI will fail with "unknown"
    When I ask the question "Is the market open?"
    Then the chat shows "Could not get an answer"
    And the question box contains "Is the market open?"

@briefing
Feature: Daily briefing

  Background:
    Given I open Market Buddy

  @TC03 @smoke
  Scenario: Get today's briefing
    Given the AI will answer "Sensex closed higher"
    When I tap "Get today's briefing"
    Then I see "Sensex closed higher"
    And I see "Fetched"
    And the AI is asked with web search about "daily briefing"

  @TC04
  Scenario: Button is locked while loading
    Given the AI response is delayed
    When I tap "Get today's briefing"
    Then I see "Searching"
    And the "Get today's briefing" button is disabled
    When the delayed response arrives
    Then the "Get today's briefing" button is enabled

  @TC05
  Scenario: Last briefing is kept after reload
    Given the AI will answer "Saved briefing text"
    When I tap "Get today's briefing"
    Then I see "Saved briefing text"
    When I reload the app
    Then I see "Saved briefing text"

  @TC06
  Scenario: Only web links are shown, five at most
    Given the AI will return these sources
      | url                   | title  |
      | javascript:alert(1)   | Unsafe |
      | https://example.com/1 | One    |
      | https://example.com/2 | Two    |
      | https://example.com/3 | Three  |
      | https://example.com/4 | Four   |
      | https://example.com/5 | Five   |
    When I tap "Get today's briefing"
    Then 4 source links are shown

  @TC07
  Scenario: A cut short answer is labelled
    Given the AI answer is cut short
    When I tap "Get today's briefing"
    Then I see "(cut short)"

  @TC08 @security
  Scenario: HTML in an answer is shown as plain text
    Given the AI will answer "<img src=x onerror=alert(1)>"
    When I tap "Get today's briefing"
    Then I see "<img src=x onerror=alert(1)>"
    And no element is created from the answer

  @TC09 @negative
  Scenario Outline: Error is explained when the call fails with <code>
    Given the AI will fail with "<code>"
    When I tap "Get today's briefing"
    Then I see "<message>"
    And the "Get today's briefing" button is enabled

    Examples:
      | code         | message                         |
      | rate_limited | You have hit your usage limit   |
      | unknown      | Could not get an answer (unknown) |

  @TC10 @negative
  Scenario: AI is unavailable
    Given the AI is unavailable
    When I tap "Get today's briefing"
    Then I see "Open this inside Claude while signed in"

  @TC11 @negative
  Scenario: Web search is unavailable
    Given web search is unavailable
    When I tap "Get today's briefing"
    Then I see "Web search is not available"
    And the AI is not called

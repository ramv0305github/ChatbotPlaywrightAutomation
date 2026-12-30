@navigation
Feature: Navigation

  Background:
    Given I open Market Buddy

  @TC01 @smoke
  Scenario: Today is the default screen
    Then the "Today" screen is shown
    And I see "not registered financial advice"

  @TC02 @smoke
  Scenario Outline: Switch to the <tab> screen
    When I go to the "<tab>" tab
    Then the "<tab>" screen is shown

    Examples:
      | tab       |
      | Gold      |
      | My stocks |
      | Ask       |

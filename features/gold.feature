@gold
Feature: Gold price

  Background:
    Given I open Market Buddy
    And I go to the "Gold" tab

  @TC12 @smoke
  Scenario: Check the rate for a city
    Given the AI will answer "24K rate for Mumbai"
    When I enter the city "Mumbai"
    And I tap "Check gold rate"
    Then I see "24K rate for Mumbai"
    And the AI is asked with web search about "in Mumbai"

  @TC13
  Scenario: India is used when no city is given
    When I tap "Check gold rate"
    Then the AI is asked with web search about "in India"

  @TC14
  Scenario: City is remembered
    When I enter the city "Pune"
    And I reload the app
    And I go to the "Gold" tab
    Then the city field shows "Pune"

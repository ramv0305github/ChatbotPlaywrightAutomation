@stocks
Feature: My stocks

  Background:
    Given I open Market Buddy
    And I go to the "My stocks" tab

  @TC15 @smoke
  Scenario: Add a stock
    When I add the stock "Infosys" bought at "1500" for "3 years"
    Then 1 stocks are listed
    And the card for "Infosys" shows "Bought at ₹1500 · Horizon: 3 years"
    And the stock form is empty

  @TC16
  Scenario: Only the company name is required
    When I add the stock "TCS" bought at "" for ""
    Then the card for "TCS" shows "Bought at ₹? · Horizon: not set"

  @TC17 @negative
  Scenario: A stock without a name is not added
    When I tap "Add stock"
    Then 0 stocks are listed
    And I see "No stocks yet"
    And the company name field has focus

  @TC18
  Scenario: Stocks are kept after reload
    When I add the stock "Infosys" bought at "1500" for "3 years"
    And I reload the app
    And I go to the "My stocks" tab
    Then 1 stocks are listed

  @TC19 @smoke
  Scenario: Ask hold or sell
    Given the AI will answer "Leaning: Hold"
    When I add the stock "Infosys" bought at "1500" for "3 years"
    And I ask hold or sell for "Infosys"
    Then the card for "Infosys" shows "Leaning: Hold"
    And the AI is asked with web search about "bought at Rs 1500"

  @TC20
  Scenario: Remove needs a second tap
    When I add the stock "Infosys" bought at "1500" for "3 years"
    And I tap remove on "Infosys"
    Then 1 stocks are listed
    And I see "Tap again to remove"
    When I tap remove on "Infosys"
    Then 0 stocks are listed

  @TC21 @security
  Scenario: HTML in a company name is shown as plain text
    When I add the stock "<img src=x>" bought at "10" for ""
    Then I see "<img src=x>"
    And no element is created from the answer

  # Known defect: the app accepts a negative buy price. Remove @fail once fixed.
  @TC22 @negative @fail
  Scenario: A negative buy price is rejected
    When I add the stock "Wipro" bought at "-5" for ""
    Then 0 stocks are listed

  # Known defect: redrawing the list mid-analysis hides the answer until reload.
  @TC23 @fail
  Scenario: Analysis still appears when another stock is added while loading
    Given the AI response is delayed
    And the AI will answer "Leaning: Sell"
    When I add the stock "Infosys" bought at "1500" for ""
    And I ask hold or sell for "Infosys"
    And I add the stock "TCS" bought at "3000" for ""
    And the delayed response arrives
    Then the card for "Infosys" shows "Leaning: Sell"

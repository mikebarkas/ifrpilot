<?php

declare(strict_types=1);

namespace Drupal\ifrpilot\Entity;

use Drupal\Core\Entity\Attribute\Bundle;
use Drupal\node\Entity\Node;
use Drupal\taxonomy\TermInterface;

/**
 * Bundle class for Question nodes (oral_question).
 *
 * Typed getters for the question's fields, so code that reads questions does
 * not depend on field names.
 */
#[Bundle(entityType: 'node', bundle: 'oral_question')]
class OralQuestion extends Node {

  /**
   * The question as an examiner asks it (the node title).
   */
  public function getQuestion(): string {
    return (string) $this->getTitle();
  }

  /**
   * The short answer, 2–4 lines.
   */
  public function getShortAnswer(): string {
    return $this->stringValue('field_short_answer') ?? '';
  }

  /**
   * The key number or rule, if any.
   */
  public function getKeyRule(): ?string {
    return $this->stringValue('field_key_rule');
  }

  /**
   * The common mistake, if any.
   */
  public function getCommonMistake(): ?string {
    return $this->stringValue('field_common_mistake');
  }

  /**
   * The citations, in the order entered.
   *
   * @return list<array{text: string, url: string}>
   *   Each citation's link text (document and paragraph, such as
   *   "14 CFR 91.169(c)") and the URL of the official text.
   */
  public function getCitations(): array {
    $citations = [];
    foreach ($this->get('field_citations') as $item) {
      $citations[] = [
        'text' => (string) $item->title,
        'url' => (string) $item->uri,
      ];
    }
    return $citations;
  }

  /**
   * The ACS elements this question covers.
   *
   * @return list<\Drupal\taxonomy\TermInterface>
   *   ACS terms, in the order entered.
   */
  public function getAcsElements(): array {
    return array_values(array_filter(
      $this->get('field_acs_elements')->referencedEntities(),
      static fn ($term) => $term instanceof TermInterface,
    ));
  }

  /**
   * The ACS codes of this question's elements, such as "IR.I.B.K2c".
   *
   * @return list<string>
   *   ACS codes, in the order entered.
   */
  public function getAcsCodes(): array {
    return array_map(
      static fn (TermInterface $term): string => (string) $term->get('field_acs_code')->value,
      $this->getAcsElements(),
    );
  }

  /**
   * The flight phases, as stored values such as "preflight" or "en_route".
   *
   * @return list<string>
   *   Flight phase values, in the order entered.
   */
  public function getFlightPhases(): array {
    return array_column($this->get('field_flight_phase')->getValue(), 'value');
  }

  /**
   * The date the answer was last checked against its sources.
   */
  public function getLastChecked(): ?\DateTimeImmutable {
    $value = $this->stringValue('field_last_checked');
    if ($value === NULL) {
      return NULL;
    }
    $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $value, new \DateTimeZone('UTC'));
    return $date === FALSE ? NULL : $date;
  }

  /**
   * Returns a single-value field's value, or NULL when it is empty.
   */
  private function stringValue(string $field_name): ?string {
    $value = $this->get($field_name)->value;
    return ($value === NULL || $value === '') ? NULL : (string) $value;
  }

}

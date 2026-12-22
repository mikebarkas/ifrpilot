<?php

declare(strict_types=1);

namespace Drupal\ifrpilot\Entity;

use Drupal\Core\Entity\Attribute\Bundle;
use Drupal\Core\Entity\EntityStorageInterface;
use Drupal\node\Entity\Node;

/**
 * Bundle class for Practice route nodes (practice_route).
 */
#[Bundle(entityType: 'node', bundle: 'practice_route')]
class PracticeRoute extends Node {

  /**
   * The fields that hold airport identifiers.
   */
  public const AIRPORT_FIELDS = [
    'field_departure',
    'field_destination',
    'field_alternate',
  ];

  /**
   * The pattern an airport identifier must match: 3–4 letters and digits.
   */
  public const AIRPORT_PATTERN = '/^[A-Za-z0-9]{3,4}$/';

  /**
   * {@inheritdoc}
   *
   * Stores airport identifiers in uppercase, as they appear on charts.
   */
  public function preSave(EntityStorageInterface $storage): void {
    parent::preSave($storage);
    foreach (self::AIRPORT_FIELDS as $field_name) {
      $value = $this->get($field_name)->value;
      if (is_string($value) && $value !== '') {
        $this->set($field_name, strtoupper(trim($value)));
      }
    }
  }

}

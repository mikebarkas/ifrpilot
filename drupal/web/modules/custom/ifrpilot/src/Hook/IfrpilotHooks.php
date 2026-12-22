<?php

declare(strict_types=1);

namespace Drupal\ifrpilot\Hook;

use Drupal\Core\Entity\EntityTypeInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\ifrpilot\Entity\PracticeRoute;

/**
 * Hook implementations for ifrpilot.
 */
final class IfrpilotHooks {

  /**
   * Implements hook_entity_bundle_field_info_alter().
   *
   * Checks that practice route airports are identifiers such as KLEE or X21.
   */
  #[Hook('entity_bundle_field_info_alter')]
  public function entityBundleFieldInfoAlter(array &$fields, EntityTypeInterface $entity_type, string $bundle): void {
    if ($entity_type->id() !== 'node' || $bundle !== 'practice_route') {
      return;
    }
    foreach (PracticeRoute::AIRPORT_FIELDS as $field_name) {
      if (isset($fields[$field_name])) {
        $fields[$field_name]->addPropertyConstraints('value', [
          'Regex' => [
            'pattern' => PracticeRoute::AIRPORT_PATTERN,
            'message' => 'Use an airport identifier: 3–4 letters and digits, such as KLEE or X21.',
          ],
        ]);
      }
    }
  }

}

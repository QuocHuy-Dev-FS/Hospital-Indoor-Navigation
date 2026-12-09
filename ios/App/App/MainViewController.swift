import Capacitor
import UIKit

/// View controller gốc của app: đăng ký plugin cục bộ HinBeacon.
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(HinBeaconPlugin())
    }
}

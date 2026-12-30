// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SecurityAudit {
    address public immutable writer;
    struct Record {
        bytes32 digest;
        uint64 timestamp;
        uint8 eventType;
    }
    mapping(bytes32 => Record) public records;
    event Recorded(bytes32 indexed referenceId, bytes32 indexed digest, uint8 eventType, uint64 timestamp);

    constructor() { writer = msg.sender; }

    function record(bytes32 referenceId, bytes32 previous, bytes32 digest, uint8 eventType) external {
        require(msg.sender == writer, "Writer only");
        require(digest != bytes32(0) && digest != previous, "Invalid digest");
        require(records[referenceId].digest == previous, "Stale digest");
        require(previous == bytes32(0) || (eventType == 1 && records[referenceId].eventType == 1), "Immutable event");
        uint64 ts = uint64(block.timestamp);
        records[referenceId] = Record(digest, ts, eventType);
        emit Recorded(referenceId, digest, eventType, ts);
    }

    function verify(bytes32 referenceId, bytes32 digest) external view returns (bool) {
        return digest != bytes32(0) && records[referenceId].digest == digest;
    }
}

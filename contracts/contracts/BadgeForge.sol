// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BadgeForge {
    struct Badge {
        address creator;
        string name;
        string description;
        string emoji;
        string category;
        uint256 totalAwarded;
        uint256 createdAt;
    }

    Badge[] public badges;
    mapping(uint256 => mapping(address => bool)) public hasBadge;
    mapping(address => uint256[]) public myBadges;
    mapping(address => uint256[]) public myCreated;

    function createBadge(string calldata name, string calldata description, string calldata emoji, string calldata category) external returns (uint256) {
        uint256 id = badges.length;
        badges.push(Badge(msg.sender, name, description, emoji, category, 0, block.timestamp));
        myCreated[msg.sender].push(id);
        return id;
    }

    function award(uint256 badgeId, address recipient) external {
        require(badges[badgeId].creator == msg.sender, "Not creator");
        require(!hasBadge[badgeId][recipient], "Already has badge");
        hasBadge[badgeId][recipient] = true;
        myBadges[recipient].push(badgeId);
        badges[badgeId].totalAwarded++;
    }

    function getBadge(uint256 id) external view returns (Badge memory) { return badges[id]; }
    function getMyBadges() external view returns (uint256[] memory) { return myBadges[msg.sender]; }
    function totalBadges() external view returns (uint256) { return badges.length; }
}
